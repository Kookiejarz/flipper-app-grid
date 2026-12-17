# <img src="docs/icon.svg" width="28" alt=""> App Grid

**English** · [简体中文](README.zh-CN.md)

App Grid is a launcher for Flipper Zero. Its **Compact** layout fits up to **36 icons** on a 128 × 64 screen.

If two icons look alike, hold **Back** to switch from Compact to **List** without losing your place. Check the name and press **OK** to launch the app. When you close it, the same app is still selected.

<p align="center">
  <a href="https://grid.liuu.org/?lang=en#icons"><img src="docs/icons.png" width="128" alt="Icons · Clock selected in the 5 × 2 grid" title="Icons"></a>
  <a href="https://grid.liuu.org/?lang=en#compact"><img src="docs/small.png" width="128" alt="Compact · Up to 36 icons in a 9 × 4 grid" title="Compact"></a>
  <a href="https://grid.liuu.org/?lang=en#list"><img src="docs/list.png" width="128" alt="List · Four app names with Clock highlighted" title="List"></a>
  <a href="https://grid.liuu.org/?lang=en#cover"><img src="docs/cover.png" width="128" alt="Cover · Clock enlarged between neighboring icons" title="Cover"></a>
  <a href="https://grid.liuu.org/?lang=en#shelf"><img src="docs/shelf.png" width="128" alt="Shelf · Tools expanded between Sub-GHz and USB" title="Shelf"></a>
</p>

<p align="center">
  <a href="https://grid.liuu.org/?lang=en#compact"><strong>Try Compact in your browser</strong></a> ·
  <a href="#install">Install</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#build">Build</a> ·
  <a href="LICENSE">MIT</a>
</p>

## Install

For **Unleashed**, [download the latest `app_grid.fap`](https://github.com/Kookiejarz/flipper-app-grid/releases/latest/download/app_grid.fap). Check the [release notes](https://github.com/Kookiejarz/flipper-app-grid/releases/latest) for the supported firmware version. For other firmware, [build with the matching SDK](#build).

1. Use [qFlipper](https://flipperzero.one/update) or [Flipper Lab](https://lab.flipper.net) to copy `app_grid.fap` to `SD/apps/Tools/`.
2. Open **Apps → Tools → App Grid** on your Flipper. The first launch scans your SD card.

## Controls

Use the **D-pad** to move. **Pinned** holds up to 10 favorites. **Recent** shows the last five apps you launched from App Grid. Your folders follow.

| Button | Press | Hold |
| --- | --- | --- |
| **OK** | Launch the selected app | Pin or unpin it |
| **Back** | Exit App Grid | Switch to the next layout |

### Layouts

App Grid remembers your layout. Click any preview above or a layout name below to try it in your browser.

| Layout | What you see | Jump between sections |
| --- | --- | --- |
| [Icons](https://grid.liuu.org/?lang=en#icons) | 5 × 2 large icons. Each section starts on a new row. | Hold ↑ or ↓ |
| [Compact](https://grid.liuu.org/?lang=en#compact) | 9 × 4 icons. Dotted lines separate sections that share a row. | Hold ↑ or ↓ |
| [List](https://grid.liuu.org/?lang=en#list) | Four app names with their icons. | Press ← or → |
| [Cover](https://grid.liuu.org/?lang=en#cover) | One large icon in the center. Press ← or → to browse. | Press ↑ or ↓ |
| [Shelf](https://grid.liuu.org/?lang=en#shelf) | One row per section. The selected row expands. | Press ↑ or ↓ |

<details>
<summary>Why is an app missing?</summary>

Put each `.fap` in a folder under `SD/apps/`. App Grid skips files directly in `SD/apps/` and scans up to three folder levels. For example, `SD/apps/Games/Arcade/snake.fap` appears under **Games**.

The index holds up to 500 apps across 32 top-level folders, depending on available memory.

</details>

<details>
<summary>Why does an updated app still show its old icon or name?</summary>

After the first scan, App Grid loads the saved index and checks file paths and sizes in the background. An update that keeps both unchanged can go undetected.

Close App Grid, delete only `SD/apps_data/app_grid/index.bin`, then reopen it. Leave `state.bin` in place to keep your pins, recent apps, and layout.

</details>

## Build

Configure [uFBT](https://github.com/flipperdevices/flipperzero-ufbt#managing-the-sdk) for your firmware. Build from the repository root.

```sh
cd app
ufbt
```

The output is `app/dist/app_grid.fap`. To install and run it over USB, connect your Flipper and run `ufbt launch` from `app/`.

<details>
<summary>SDK versions and desktop preview</summary>

Version 1.5 compiled against the official 1.5.1 SDK (API 88.2) and Unleashed `unlshd-092` (API 88.4). These checks cover compilation only.

If your SDK is in `~/.ufbt`, you can also run `./build_fap.sh` from the repository root.

To test navigation and render the [preview sheet](docs/preview.png) with the [device UI code](app/grid.c), run `bash sim/build.sh` from the repository root. The script needs the canvas simulator at `../radio_fishing/sim` and the firmware’s u8g2 library. Set `U8G2` to the library directory.

</details>
