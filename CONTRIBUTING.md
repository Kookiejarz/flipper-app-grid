# Contributing to App Grid

Thanks for helping. Issues and pull requests are welcome in English or Chinese.

## Icons

The easiest way to help is an icon for an app that ships without one. The format
and the steps are in [`app/icons/README.md`](app/icons/README.md). In short: a
10 × 10 black-and-white PNG named after the `.fap`, one line in `app_grid.c`, and
`python3 tools/icons.py --write`.

## Layouts

New layouts are welcome, the more inventive the better. A layout is one drawing
function in [`app/grid.c`](app/grid.c), on a 128 × 64 black-and-white screen:

1. Add its name to the `GridLayout` enum in [`app/grid.h`](app/grid.h), at the end
   and inside `#if GRID_MORE_LAYOUTS`: layouts are saved by number, and new ones stay
   behind that switch until they have been tried on a Flipper.
2. Add a row to `layouts[]` in `grid.c`. Layouts that scroll in rows give `cols` and
   `rows`; the others give 0 and get one strip per folder.
3. Add a case to `grid_key()` if left, right, up and down should do something other
   than the nearest existing layout, and a case to `draw_page()` that calls your
   `draw_...()` function.
4. Draw with the helpers already there: `draw_cell()` and `mark_under()` /
   `mark_over()` give the five highlight styles for free, `draw_name()` scrolls a long
   name, and `draw_top_bar()`, `draw_heading()` or `draw_band()` show the folder.
5. Add it to the lists in [`sim/main.c`](sim/main.c) and run
   `SIM_FLAGS=-DGRID_MORE_LAYOUTS=1 bash sim/build.sh`: it walks every key from every
   app in every layout and draws `build/preview.png`. Put that picture in the pull
   request.

## Code

- The UI (`app/grid.c`) is plain C on the Canvas API and also builds into the
  desktop preview in `sim/`. The Flipper side (`app/app_grid.c`) finds apps, keeps
  pins and recents, and launches.
- Build with `ufbt` in `app/`. Every pull request is built against the latest
  Official, Momentum and Unleashed releases by GitHub Actions; all three must pass.
- Saved files are read by position: add new fields at the end of `State`, and
  change `INDEX_MAGIC` when `GridItem` or the built-in icons change.
- Run `bash sim/build.sh` with and without `SIM_FLAGS=-DGRID_MORE_LAYOUTS=1`;
  both must end with `all checks passed`.

## Releases

Bump `fap_version` in `app/application.fam`, add a section to
`app/docs/changelog.md`, and push a `v<version>` tag. The Build workflow attaches
one `.fap` per firmware to that release.
