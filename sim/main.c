/* Desktop preview of App Grid with the apps found in an SD card backup. */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "../app/grid_internal.h"
#include "canvas_sim.h"
#include "preview_items.h"

/* The on-device State stores a number, including in installations from 2.0. */
_Static_assert(
    GridLayoutIcons == 0 && GridLayoutCompact == 1 && GridLayoutList == 2 &&
        GridLayoutCover == 3 && GridLayoutShelf == 4 && GridLayoutFlow == 5 &&
        GridLayoutDock == 6 && GridLayoutRing == 7 && GridLayoutTiles == 8 &&
        GridLayoutPages == 9 && GridLayoutColumns == 10 && GridLayoutWheel == 11 &&
        GridLayoutStack == 12,
    "Append new layouts without renumbering saved preferences");

static Grid grid;
static const char* out_dir;

static void snap(const char* name) {
    char path[512];
    Canvas* c = canvas_sim_get();
    grid_draw(&grid, c);
    snprintf(path, sizeof(path), "%s/%s.pgm", out_dir, name);
    if(canvas_sim_write_pgm(c, path) != 0) exit(1);
}

static void press(GridKey key, GridPress how, int times) {
    while(times--) grid_key(&grid, key, how);
}

static uint16_t find(const char* name) {
    for(uint16_t i = 0; i < grid.count; i++) {
        if(strstr(grid.items[i].name, name)) return i;
    }
    return 0;
}

static void check(bool ok, const char* what) {
    if(ok) return;
    printf("FAILED in layout %u at cell %u: %s\n", grid.layout, grid.at, what);
    exit(1);
}

/* the highlight is on a real cell, and on screen in the layouts that scroll */
static void check_place(void) {
    GridPlace place, again;
    check(grid.at < grid.cell_count, "highlight on a cell");
    grid_remember(&grid, &place);
    uint16_t top = grid.top;
    check(place.below_top < 4, "highlight on screen");
    grid_return(&grid, &place);
    grid_remember(&grid, &again);
    check(grid.top == top && !memcmp(&place, &again, sizeof(place)), "returns to the same place");
}

static void jump_to(uint16_t item) {
    grid.at = 0;
    if(item) {
        while(grid.cells[grid.at] != item || grid.at < grid.first[2]) grid.at++;
    }
    grid_layout(&grid);
}

/* the next layout, through the settings page as a person would */
static void next_layout(void) {
    check(grid_key(&grid, GridBack, GridLong) == GridNothing && grid.settings, "holding back opens the settings");
    grid.setting = 0;
    check(grid_key(&grid, GridRight, GridShort) == GridChanged, "right changes the layout");
    check(grid_key(&grid, GridOk, GridShort) == GridNothing && !grid.settings, "OK closes the settings");
}

/* every key from every cell: nothing may crash or lose the highlight, and the
 * layout has to be able to reach every app */
static void walk_everything(void) {
    Canvas* c = canvas_sim_get();
    for(uint16_t cell = 0; cell < grid.cell_count; cell++) {
        for(int key = GridUp; key <= GridRight; key++) {
            for(int how = GridShort; how <= GridRepeat; how++) {
                grid.at = cell;
                grid_layout(&grid);
                check(grid.at == cell, "laying out again keeps the place");
                grid_key(&grid, (GridKey)key, (GridPress)how);
                check_place();
            }
        }
        if(cell % 7 == 0) grid_draw(&grid, c);
    }
    GridKey forward = grid_layouts[grid.layout].navigation == NavVertical ? GridDown : GridRight;
    grid.at = 0;
    for(uint16_t cell = 0; cell < grid.cell_count; cell++) {
        check(grid.at == cell, "forward goes through every app");
        press(forward, GridShort, 1);
    }
    check(grid.at == 0, "forward goes round");
    GridItem* kept = malloc(grid.count * sizeof(GridItem));
    memcpy(kept, grid.items, grid.count * sizeof(GridItem));
    for(int i = 0; i < 60; i++) {
        press(GridOk, GridLong, 1);
        check_place();
        press(GridDown, GridShort, 3);
        press(GridRight, GridShort, 1);
    }
    memcpy(grid.items, kept, grid.count * sizeof(GridItem)); /* the pins as they were */
    free(kept);
    grid_layout(&grid);
}

int main(int argc, char** argv) {
    if(argc != 2) return 2;
    out_dir = argv[1];

    snap("0_empty");
    grid_make_room(&grid, sizeof(preview_items) / sizeof(preview_items[0]));
    grid.count = grid.room;
    memcpy(grid.items, preview_items, grid.count * sizeof(GridItem));
    grid.group_count = sizeof(preview_groups) / sizeof(preview_groups[0]);
    for(uint8_t i = 0; i < grid.group_count; i++) snprintf(grid.groups[i], sizeof(grid.groups[i]), "%s", preview_groups[i]);
    grid_layout(&grid);
    snap("1_first_run");

    /* a lived-in state: a few pins, a few recents */
    grid.items[find("Snake")].pinned = 1;
    grid.items[find("Bluetooth Remote")].pinned = 1;
    grid.items[find("Weather")].pinned = 1;
    grid.items[find("Picopass")].pinned = 1;
    grid_touch(&grid, find("Tetris"));
    grid_touch(&grid, find("NRF24"));
    grid_touch(&grid, find("Clock"));
    grid_layout(&grid);

    static const char* const names[GridLayoutCount] = {
#define GRID_LAYOUT(label, slug, nav, cols, rows, joined) [GridLayout##label] = #slug,
#include "../app/layouts.def"
#undef GRID_LAYOUT
    };
    printf("%d layouts\n", (int)GridLayoutCount);
    for(int layout = 0; layout < GridLayoutCount; layout++) {
        char name[32];
        check(grid.layout == layout, "layouts come in order");
        const GridLayoutSpec* spec = &grid_layouts[layout];
        check(names[layout] && spec->draw && spec->name, "complete layout registration");
        check((spec->cols > 0) == (spec->rows > 0), "both row dimensions are defined");
        check(spec->navigation != NavGrid || spec->cols, "a grid needs columns");
        check(!spec->joined || spec->cols, "only a grid can join folders");
        check(spec->navigation != NavVertical || spec->cols <= 1, "vertical navigation advances one app");
        snprintf(name, sizeof(name), "%d%c_%s_switched", layout + 1, 'a', names[layout]);
        snap(name);
        jump_to(0);
        snprintf(name, sizeof(name), "%d%c_%s_pinned", layout + 1, 'b', names[layout]);
        snap(name);
        jump_to(find("NFC Eink"));
        snprintf(name, sizeof(name), "%d%c_%s_middle", layout + 1, 'c', names[layout]);
        snap(name);
        jump_to((uint16_t)(find("Sub-GHz Remote") ? find("Sub-GHz Remote") : find("Weather")));
        snprintf(name, sizeof(name), "%d%c_%s_long_folder", layout + 1, 'd', names[layout]);
        snap(name);
        /* Starting in Pinned, a section jump should land on the first recent app. */
        jump_to(0);
        GridKey jump = spec->navigation == NavVertical ? GridRight : GridDown;
        press(jump, spec->navigation == NavGrid ? GridLong : GridShort, 1);
        check(grid.at == grid.first[SectionRecent], "section jump follows the layout controls");
        walk_everything();

        /* changing the layout keeps the highlight on the same app in the same section */
        jump_to(find("NFC Eink"));
        GridPlace before, after;
        grid_remember(&grid, &before);
        next_layout();
        grid_remember(&grid, &after);
        check(!strcmp(before.file, after.file) && !strcmp(before.section, after.section), "same app after the change");
    }
    check(grid.layout == 0, "layouts go round");

    /* Run every theme under every highlight, even those that use a fixed focus. */
    static const char* const marks[GridMarkCount] = {"fill", "outline", "dots", "corners", "lift"};
    for(int m = 0; m < GridMarkCount; m++) {
        for(uint8_t k = 0; k < GridLayoutCount; k++) {
            char name[48];
            grid.mark = (uint8_t)m;
            grid.layout = k;
            jump_to(find("NFC Eink"));
            snprintf(name, sizeof(name), "m%d_%s_%s", m, marks[m], names[k]);
            snap(name);
        }
    }
    grid.mark = GridMarkFill;

    /* a long name moves along where it does not fit, and starts again */
    static const uint8_t named[] = {GridLayoutIcons, GridLayoutList, GridLayoutCover, GridLayoutFlow,
        GridLayoutDock, GridLayoutTiles, GridLayoutColumns, GridLayoutWheel, GridLayoutStack,
    };
    uint16_t long_one = find("LCD and Notifications"); /* as long as a name can be */
    char kept[GRID_NAME];
    strcpy(kept, grid.items[long_one].name);
    strcpy(grid.items[long_one].name, "Weather Station Decoder");
    for(size_t k = 0; k < sizeof(named); k++) {
        grid.layout = named[k];
        jump_to(long_one);
        static const uint16_t steps[] = {0, 6, 9, 40};
        for(size_t i = 0; i < sizeof(steps) / sizeof(steps[0]); i++) {
            char name[48];
            grid.scroll = steps[i];
            snprintf(name, sizeof(name), "n%u_%s_%u", (unsigned)k, names[named[k]], steps[i]);
            Canvas* c = canvas_sim_get();
            bool moves = grid_draw(&grid, c);
            if(!i) printf("%s: a 23-letter name %s\n", names[named[k]], moves ? "moves" : "fits");
            /* Cover, Flow and Dock have the whole width, enough for any name */
            bool whole = named[k] == GridLayoutCover || named[k] == GridLayoutFlow ||
                         named[k] == GridLayoutDock;
            check(moves == !whole, "a long name moves where it is cut");
            snap(name);
        }
        grid.scroll = 0;
    }
    strcpy(grid.items[long_one].name, kept);
    grid.layout = GridLayoutCover;
    jump_to(find("NFC Eink"));
    check(!grid_draw(&grid, canvas_sim_get()), "a short name stays");
    grid.layout = GridLayoutIcons;
    grid_layout(&grid);

    /* the settings page: two rows, both going round either way */
    check(grid_key(&grid, GridBack, GridLong) == GridNothing && grid.settings, "settings open");
    snap("s1_settings");
    check(grid_key(&grid, GridUp, GridShort) == GridNothing && grid.setting == 1, "up from the top goes to the last row");
    check(grid_key(&grid, GridRight, GridShort) == GridChanged && grid.mark == GridMarkOutline, "the next style");
    for(int i = 0; i < GridMarkCount - 1; i++) grid_key(&grid, GridRight, GridRepeat);
    check(grid.mark == GridMarkFill, "styles go round");
    snap("s2_settings_highlight");
    check(grid_key(&grid, GridDown, GridShort) == GridNothing && grid.setting == 0, "down from the bottom goes round");
    check(grid_key(&grid, GridLeft, GridShort) == GridChanged && grid.layout == GridLayoutCount - 1, "layouts go round backwards");
    grid.setting = 1;
    check(grid_key(&grid, GridLeft, GridShort) == GridChanged && grid.mark == GridMarkLift, "styles go round backwards");
    check(grid_key(&grid, GridOk, GridLong) == GridNothing && grid.settings, "a long OK does not close it");
    check(grid_key(&grid, GridBack, GridShort) == GridNothing && !grid.settings, "back closes it, not the app");
    grid.mark = GridMarkFill;
    grid.layout = GridLayoutIcons;
    grid_make_room(&grid, 0);

    /* as many apps as there can be, in one folder, and a single one */
    for(uint16_t count = GRID_MAX; count; count = count > 1 ? 1 : 0) {
        grid_make_room(&grid, count);
        grid.count = count;
        grid.group_count = 1;
        for(uint16_t i = 0; i < count; i++) snprintf(grid.items[i].file, GRID_FILE, "Games/%u.fap", i);
        grid_layout(&grid);
        for(int layout = 0; layout < GridLayoutCount; layout++) {
            walk_everything();
            next_layout();
        }
        grid_make_room(&grid, 0);
    }
    printf("all checks passed\n");
    return 0;
}
