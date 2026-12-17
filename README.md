<div align="center">

# App Grid

**An icon grid launcher for the Flipper Zero.**
Every app on your SD card on one screen, your pins and recent apps up front,
and back to the same spot when you leave an app.

[![Download](https://img.shields.io/github/v/release/Kookiejarz/flipper-app-grid?label=download&color=ff8200)](https://github.com/Kookiejarz/flipper-app-grid/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Flipper Zero](https://img.shields.io/badge/Flipper%20Zero-.fap-ff8200)

<img src="docs/preview.png" alt="App Grid in all five layouts" width="760">

</div>

## Why

The stock app browser is a list of folders. Getting to the app you use every
day means opening a folder, scrolling, and doing it again next time. App Grid
puts every app in a grid you can move around with the D-pad, keeps the ones you
use most at the front, and remembers where you were.

- **Pinned apps**: hold OK on any app to pin it (up to 10)
- **Recent apps**: the last five you started, newest first
- **Five layouts**, switched by holding Back: Icons, Small, List, Cover and Shelf
- **Comes back to you**: leave the app you started and the grid reopens on it
- **Starts instantly**: the last grid shows at once, and only new or changed apps
  are read from the card in the background
- **Icons for everything**: the built-in settings apps, which ship without an
  icon, get drawn ones

## Install

1. Download `app_grid.fap` from the [latest release](https://github.com/Kookiejarz/flipper-app-grid/releases/latest).
2. Copy it to `SD/apps/Tools/` with [qFlipper](https://flipperzero.one/update) or [Flipper Lab](https://lab.flipper.net), or put the SD card in a reader.
3. On the Flipper: **Apps → Tools → App Grid**.

The release is built for the Unleashed firmware (unlshd-092). On other firmware,
[build it yourself](#build-from-source): a `.fap` only runs on the firmware API
it was built for.

Tip: put App Grid in a quick-launch slot (**Settings → Desktop → Favorite App**)
and it becomes your home screen.

## Controls

| Key | Does |
| --- | --- |
| Arrows | Move the highlight |
| OK | Start the highlighted app |
| Hold OK | Pin or unpin it |
| Hold Up / Down | In the grid layouts, jump to the previous or next folder |
| Hold Back | Next layout (its name shows in the corner) |
| Back | Leave App Grid |

| Layout | Looks like |
| --- | --- |
| **Icons** | 5 × 2 large icons |
| **Small** | 9 × 4 small icons, folders running together |
| **List** | icon and name, one folder after another; Left and Right change the folder |
| **Cover** | one big icon with its neighbours beside it; Up and Down change the folder |
| **Shelf** | a row per folder, the current one enlarged |

Apps are found up to three folders deep under `SD/apps` (an app in
`Games/Arcade` is listed under `Games`), up to 500 in all.

## How it works

- On start, the grid from the last run is drawn straight away. A background
  thread fingerprints the card's listing (names and sizes) and, if anything
  changed, reads the manifests of only the new or replaced apps. Its own manifest
  reader needs a handful of large reads per app instead of the firmware's many
  small seeks.
- A chosen app is queued with the firmware's loader together with App Grid, so
  leaving that app brings the grid back with the same app highlighted. If the
  app queued others of its own (NFC does, to go to MFKey and back), the grid
  steps aside until they have finished.
- The index, pins, recents and layout are kept in `SD/apps_data/app_grid/`.

## Build from source

With [uFBT](https://github.com/flipperdevices/flipperzero-ufbt), pointed at your
firmware's SDK:

```bash
cd app
ufbt            # builds dist/app_grid.fap
ufbt launch     # builds, copies it to the Flipper and starts it
```

`build_fap.sh` does the same with an SDK already installed in `~/.ufbt`,
without the `ufbt` pip package.

### Desktop preview

`sim/` builds the UI code (`app/grid.c`) on the desktop, draws every layout into
`build/preview.png`, and checks that every key from every cell keeps the
highlight on a real app. It needs two things that are not in this repository: a
canvas simulator in `../radio_fishing/sim` and the firmware's u8g2 library
(`U8G2=...` points at it). `sim/extract.py` turns an SD card backup into
`sim/preview_items.h`.

## Related

- [Fav Launcher](https://github.com/tbelbek/flipper-fav-launcher) shows your
  Archive favorites (saved remotes, cards and signals) as an icon grid. App
  Grid is for the apps themselves.

## License

[MIT](LICENSE)
