/* Extra LCD states for the App Grid site. Use the same renderer as the device. */
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <png.h>

#include "grid_internal.h"
#include "canvas_sim.h"
#include "preview_items.h"

static Grid g;
static unsigned folder;
static unsigned add(const char* name, const int rows[10]) {
    unsigned id=g.count++;
    assert(id<g.room);
    GridItem* it=&g.items[id];
    snprintf(it->name,sizeof(it->name),"%s",name);
    snprintf(it->file,sizeof(it->file),"demo/%u.fap",id);
    it->group=folder;
    for(int y=0;y<10;y++){
        it->icon[2*y]=rows[y]&255;
        it->icon[2*y+1]=rows[y]>>8;
    }
    return id;
}
static unsigned example(unsigned index){
    assert(index<sizeof(preview_items)/sizeof(preview_items[0]));
    unsigned id=g.count++;
    assert(id<g.room);
    g.items[id]=preview_items[index];
    // Compact names keep the right-hand folder label legible.
    const char* compact[]={[1]="Remote",[2]="FindMy",[6]="Signal Gen.",[8]="Share IR",
        [12]="Share NFC",[19]="Share",[23]="Playlist",[24]="Remote",[25]="Scheduler",
        [28]="Weather",[34]="Detector",[38]="Keyboard",[48]="Dallas",[50]="Converter"};
    if(index<sizeof(compact)/sizeof(compact[0])&&compact[index]){
        snprintf(g.items[id].name,sizeof(g.items[id].name),"%s",compact[index]);
    }
    g.items[id].group=folder;
    return id;
}
/* The three short presses each layout's autoplay shows: r for right, d for down. */
static const char demo_keys[GridLayoutCount][4]={
    [GridLayoutIcons]="ddr",[GridLayoutCompact]="ddr",[GridLayoutList]="ddd",[GridLayoutCover]="rdr",
    [GridLayoutShelf]="rdd",[GridLayoutFlow]="rrr",[GridLayoutDock]="rrr",[GridLayoutRing]="rrr",
    [GridLayoutTiles]="rdr",[GridLayoutPages]="rdd",
    [GridLayoutColumns]="ddd",[GridLayoutWheel]="ddd",[GridLayoutStack]="ddd"};
/* Layouts that go across a folder's apps, a step at a time */
static bool strip(unsigned mode){
    return grid_layouts[mode].navigation==NavHorizontal;
}
static void group(const char* label){
    folder=g.group_count++;
    snprintf(g.groups[folder],sizeof(g.groups[folder]),"%s",label);
}
static void frame(unsigned n, unsigned top, unsigned focus) {
    g.top=top;
    g.at=focus;
    assert(focus<g.cell_count);
    grid_layout(&g);
    Canvas *c=canvas_sim_get();
    grid_draw(&g,c);
    enum {SCALE=4,W=128*SCALE,H=64*SCALE};
    static uint8_t rgb[H][W][3];
    for(int y=0;y<H;y++) for(int x=0;x<W;x++){
        int ink=canvas_sim_pixel(c,x/SCALE,y/SCALE);
        rgb[y][x][0]=ink?0:254;rgb[y][x][1]=ink?0:138;rgb[y][x][2]=ink?0:44;
    }
    png_image png={0};
    png.version=PNG_IMAGE_VERSION;png.width=W;png.height=H;png.format=PNG_FORMAT_RGB;
    char path[90];
    if(n>=200)snprintf(path,sizeof(path),"pages/start-%u.png",g.layout);
    else if(n>=100)snprintf(path,sizeof(path),"pages/auto-%u-%02u.png",g.layout,n-100);
    else snprintf(path,sizeof(path),"pages/%u-%02u.png",g.layout,n);
    assert(png_image_write_to_file(&png,path,0,rgb,0,NULL));
    printf("%u %02u %s / %s\n",g.layout,n,section_name(&g,section_of(&g,focus)),grid_selected(&g)->name);
}
/* Decode the unscaled in-app 10x10 icon cells from the bundled qFlipper
   captures for the demo. The PNGs themselves remain untouched. */
static uint8_t capture[256][512][3];
static void load_icons(unsigned mode){
    char name[50];snprintf(name,sizeof(name),"public/assets/ss%u.png",mode);
    png_image image={0};
    image.version=PNG_IMAGE_VERSION;
    assert(png_image_begin_read_from_file(&image,name));
    assert(image.width==512 && image.height==256);
    image.format=PNG_FORMAT_RGB;
    assert(png_image_finish_read(&image,NULL,capture,0,NULL));
    png_image_free(&image);
}
static void read_cell(GridItem *it, int x, int y, bool selected){
    memset(it->icon,0,sizeof(it->icon));
    for(int j=0;j<10;j++)for(int i=0;i<10;i++){
        bool ink=capture[(y+j)*4][(x+i)*4][0]<128;
        if(ink!=selected)it->icon[j*2+i/8]|=1u<<(i%8);
    }
}
int main(void){
    grid_make_room(&g,100);
    group("Bluetooth");
    example(1);example(2);
    group("GPIO");
    example(3);example(4);unsigned signal=example(6);
    add("Voltmeter",(int[]){0,252,258,585,585,585,553,529,258,252});
    group("Games");
    add("Dice",(int[]){0,510,258,326,258,274,258,326,258,510});
    add("Minesweeper",(int[]){0,32,340,248,136,482,250,252,340,32});
    add("Pong",(int[]){32,32,0,36,388,132,164,128,32,32});
    unsigned snake=example(7);
    add("Tic Tac Toe",(int[]){68,325,70,1023,84,108,1023,68,452,68});
    group("Infrared");
    example(8);unsigned ir=example(9);example(10);
    group("Media");
    add("Metronome",(int[]){48,72,580,260,138,74,34,34,510,258});
    example(11);
    add("Music Player",(int[]){504,264,504,264,264,264,456,487,239,7});
    add("Recorder",(int[]){120,132,132,132,645,645,258,252,48,252});
    group("NFC");
    example(12);example(14);example(15);example(16);
    group("RFID");
    example(17);
    group("Sub-GHz");
    example(19);example(20);example(23);example(24);example(25);unsigned weather=example(28);
    group("Tools");
    unsigned tools=folder+SectionFolders;
    add("App Grid",(int[]){463,463,463,463,0,0,463,463,463,463});
    add("App Manager",(int[]){0,1020,1020,1020,1020,1020,1020,1020,1020,0});
    g.items[example(29)].pinned=1;
    unsigned clock=example(30);g.items[clock].pinned=1;
    example(31);
    g.items[add("FlipNote",(int[]){510,513,513,513,737,673,673,513,513,510})].pinned=1;
    g.items[add("HEX Viewer",(int[]){0,0,14,17,401,113,113,401,14,0})].pinned=1;
    add("Level",(int[]){32,16,508,2,257,514,508,64,32,0});
    add("Notes",(int[]){510,513,765,513,765,513,513,1022,96,192});
    example(33);example(32);example(34);
    add("Timer",(int[]){120,48,252,306,561,561,513,258,132,120});
    group("USB");
    add("Gamepad",(int[]){0,120,132,258,529,573,753,529,258,252});
    example(36);example(37);example(38);
    group("iButton");
    example(48);example(49);example(50);
    grid_touch(&g,ir);grid_touch(&g,weather);grid_touch(&g,signal);grid_touch(&g,snake);grid_touch(&g,clock);
    FILE* manifest=fopen("pages/layouts.tsv","w");
    assert(manifest);
    for(int mode=0;mode<GridLayoutCount;mode++){
        const GridLayoutSpec* spec=&grid_layouts[mode];
        assert(strlen(demo_keys[mode])==3 && strspn(demo_keys[mode],"rd")==3);
        fprintf(manifest,"%s\t%s\n",spec->name,demo_keys[mode]);
        bool vertical=spec->navigation==NavVertical && !spec->cols;
        g.layout=mode;
        g.cell_count=0;
        grid_layout(&g);
        /* Begin at the same place as the capture, or near Clock in Tools. */
        g.at=mode==GridLayoutList?1:g.first[tools]+((strip(mode)||vertical)?3:0);
        g.top=mode==GridLayoutIcons||mode==GridLayoutTiles||mode==GridLayoutPages?row_of(&g,g.at):
            mode==GridLayoutCompact?row_of(&g,g.at)-2:0;
        grid_layout(&g);
        GridItem saved[100];
        memcpy(saved,g.items,g.count*sizeof(GridItem));
        uint16_t savedCells[GRID_MAX+GRID_PINS+GRID_RECENTS];
        memcpy(savedCells,g.cells,g.cell_count*sizeof(uint16_t));
        if(mode==GridLayoutCompact){
            /* Align the starting column and all 36 cells with the capture.
               Five slots make the demo strip wrap on the same column. */
            folder=tools-SectionFolders-1;
            for(unsigned i=0;i<5;i++)example(19+i);
            g.cell_count=0;grid_layout(&g);
            g.at=g.first[tools];
            unsigned before=g.at-25;
            assert(before%9==0);
            g.top=before/9;
            load_icons(1);
            for(int i=0;i<36;i++){
                GridItem* it=&g.items[g.cells[before+i]];
                read_cell(it,1+13*(i%9),15+12*(i/9),i==25);

            }
        }else if(mode==GridLayoutList){
            load_icons(2);
            for(int i=0;i<4;i++)read_cell(&g.items[g.cells[i]],3,13+13*i,i==1);
        }else{
            load_icons(1);
            for(int i=0;i<11;i++)read_cell(&g.items[g.cells[g.first[tools]+i]],1+13*((25+i)%9),15+12*((25+i)/9),i==0);
        }
        unsigned start_top=g.top, start_cell=g.at;
        /* Preserve the five original qFlipper captures. */
        if(mode>GridLayoutShelf)frame(200,g.top,g.at);
        for(unsigned i=1;i<=3;i++){
            GridKey key=demo_keys[mode][i-1]=='r'?GridRight:GridDown;
            assert(grid_key(&g,key,GridShort)==GridNothing);
            frame(100+i,g.top,g.at);
        }
        assert(g.at!=start_cell);
        if(mode==GridLayoutIcons||mode==GridLayoutCompact||mode==GridLayoutList)assert(g.top!=start_top);
        if(mode==GridLayoutCompact)g.count-=5;
        memcpy(g.items,saved,g.count*sizeof(GridItem));
        g.cell_count=0;grid_layout(&g);
        assert(!memcmp(g.cells,savedCells,g.cell_count*sizeof(uint16_t)));
        unsigned n=0;
        if(mode==GridLayoutCover)continue;
        if(vertical){
            /* These layouts move one app per down press, including at folder boundaries. */
            g.at=start_cell;
            g.top=start_top;
            for(unsigned i=1;i<g.cell_count;i++){
                assert(grid_key(&g,GridDown,GridShort)==GridNothing);
                assert(g.at!=start_cell);
                frame(++n,g.top,g.at);
            }
            assert(grid_key(&g,GridDown,GridShort)==GridNothing && g.at==start_cell);
        }else if(strip(mode)||mode==GridLayoutPages){
            /* One screen per folder after Tools. Shelf and Pages start each at its first app; the
               others put it two in, so that it has neighbours on both sides. */
            /* The real screen opens on Tools, with Sub-GHz above and USB below. */
            for(int k=1;k<section_count(&g);k++){
                unsigned section=(tools+k)%section_count(&g);
                unsigned size=section_size(&g,section);
                if(!size)continue;
                unsigned in=mode==GridLayoutShelf||mode==GridLayoutPages?0:(size>2?2:size-1);
                frame(++n,mode==GridLayoutPages?row_of(&g,g.first[section]):0,g.first[section]+in);
            }
        }else if(mode==GridLayoutIcons||mode==GridLayoutTiles){
            unsigned first=row_of(&g,g.first[tools]);
            for(unsigned r=first+2;r<row_count(&g);r+=2)frame(++n,r,row_at(&g,r).first);
            for(unsigned r=0;r<first;r+=2)frame(++n,r,row_at(&g,r).first);
        }else if(mode==GridLayoutCompact){
            frame(++n,0,0);
            for(unsigned r=1;r+4<row_count(&g);r++)frame(++n,r,row_at(&g,r).first);
        }else{
            for(unsigned r=4;r<row_count(&g);r+=4)frame(++n,r,row_at(&g,r).first);
        }
    }
    assert(fclose(manifest)==0);
    printf("%u sample apps, %u cells, %u sections\n",g.count,g.cell_count,section_count(&g));
    grid_make_room(&g,0);
}
