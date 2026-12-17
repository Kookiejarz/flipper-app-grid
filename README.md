# <img src="docs/icon.svg" width="28" height="28" alt=""> App Grid

Browse Flipper Zero apps by icon, with your pins and five most recent apps up front. Close an app and the grid reopens where you left off.

<p>
  <img src="docs/icons.png" width="32%" alt="Icons layout with Clock selected in Pinned">
  <img src="docs/cover.png" width="32%" alt="Cover layout with Clock centered between four other apps">
  <img src="docs/shelf.png" width="32%" alt="Shelf layout with Clock selected in the Tools row">
</p>

[**Download .fap**](https://github.com/Kookiejarz/flipper-app-grid/releases/latest/download/app_grid.fap) · [Releases](https://github.com/Kookiejarz/flipper-app-grid/releases) · [MIT](LICENSE)

## Install

Copy `app_grid.fap` to `SD/apps/Tools/` with [qFlipper](https://flipperzero.one/update) or [Flipper Lab](https://lab.flipper.net). Open **Apps → Tools → App Grid**.

The download targets Unleashed `unlshd-092`. If your firmware uses a different API, [build from source](#build-from-source) with its SDK.

## Controls

| Button | Action |
| --- | --- |
| D-pad | Move the selection |
| OK | Launch |
| Hold OK | Pin or unpin (up to 10) |
| Back | Exit App Grid |
| Hold Back | Cycle through five layouts |

<details>
<summary>Five layouts and their shortcuts</summary>

| Layout | View | Jump between sections |
| --- | --- | --- |
| Icons | 5 × 2 grid | Hold ↑ or ↓ |
| Small | 9 × 4 grid | Hold ↑ or ↓ |
| List | Four app names and icons | ← or → |
| Cover | One large icon with its neighbors | ↑ or ↓ |
| Shelf | One row per section | ↑ or ↓ |

App Grid remembers your layout. [Preview all five](docs/preview.png).

</details>

<details>
<summary>App folders and cache</summary>

App Grid looks up to three folders deep under `SD/apps/` and lists up to 500 apps across 32 folders, subject to available memory. A file in `Games/Arcade/` appears under **Games**. Loose files directly in `SD/apps/` are skipped.

After the first scan, App Grid shows the cached list while it checks file paths and sizes in the background. If a replacement has the same path and size, its old icon or name can stick around. Close App Grid and remove just `SD/apps_data/app_grid/index.bin` to refresh the list. Your pins, recents and layout live in `state.bin`.

</details>

## Build from source

Set up [uFBT](https://github.com/flipperdevices/flipperzero-ufbt) for your firmware and start in the repository root.

```sh
cd app
ufbt
```

The build creates `app/dist/app_grid.fap`. To install and run it over USB, run `ufbt launch` from `app/`.

<details>
<summary>Local build and desktop preview</summary>

With an SDK already in `~/.ufbt`, run `./build_fap.sh` from the repository root.

`bash sim/build.sh` tests navigation and renders `build/preview.png` using [the app's UI code](app/grid.c). It needs two external dependencies, the canvas simulator in `../radio_fishing/sim` and the firmware's u8g2 library (set `U8G2` to its directory).

</details>
