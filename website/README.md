# App Grid for Flipper Zero

[Live demo](https://grid.liuu.org/?lang=en) · [中文预览](https://grid.liuu.org/?lang=zh)

An interactive preview of ten launcher layouts on a WebGL model. The initial LCD view of Icons, Compact, List, Cover and Shelf is an original Flipper Zero screen capture; Flow, Dock, Ring, Tiles and Pages open on a screen drawn by App Grid’s `grid_draw`. The 97 additional manual screens and 30 automatic cursor states use the same function and sample apps. Tap the display to enlarge the preview.

## Local preview

Netlify runs `python3 website/build.py` and serves `website/dist/`. The build embeds the stylesheet, all three WOFF2 fonts and the initial language selection in the HTML, so the first frame does not depend on extra font or script requests. Chinese characters use the device’s system fonts.

Run these commands from `website/` with Python 3.9 or newer, then open [the local preview](http://127.0.0.1:8000/).

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

To make an offline HTML file that opens directly in a browser, run `python3 standalone.py`. It inlines the fonts, screenshots, model and notices. Browsers without WebGL 2 or gzip decompression can operate the same display on a pre-rendered case.

## Interaction

- The preview cycles through all ten layouts, one every 2.8 seconds. Each layout demonstrates three short button presses. Adjust `interval` and `stepTimes` in `public/main.js` to change the timing. Press P to pause or resume.
- Browsing apps suspends autoplay until a layout is selected. The viewer remembers a separate position in each layout. Re-select the active layout to reset its page. Dialogs and hidden tabs suspend playback. Reduced-motion settings start with autoplay off.
- Swipe horizontally for layouts or vertically for more apps in every layout but Cover. The wheel, D-pad and keyboard arrows follow the same directions. Cover has one preview. Click the LCD or center button to zoom. Escape closes a dialog.
- Language follows the browser by default and can be switched at the top of the page. Try `?lang=zh#compact` or `?lang=en#shelf` for a specific initial view.
- The download panel offers the Official, Momentum and Unleashed builds, and instructions for compiling against another firmware SDK. On a real device, hold Back to change layouts.

The four squares in the App Grid logo hop clockwise once on load. Hover over the logo or activate the home link to replay. The first word of the headline turns once on load and on returning to Icons. Tap, hover over or focus and activate the word to replay. Selecting title text suspends the flip. Both animations respect reduced motion.

The tagline uses Cormorant Garamond Italic. All three typefaces and the four-square site icon are local.

## Releases

The Build workflow attaches `app_grid-official.fap`, `app_grid-momentum.fap` and `app_grid-unleashed.fap` to each `v*` tag’s release, and every Monday rebuilds them for the latest release of each firmware. Each asset label names the firmware version, for example `Official 1.5.1 · F7 · API 88.2`. Releases before 1.6 also carry `app_grid.fap`, the Unleashed build under its old name. The site and both READMEs use GitHub’s `releases/latest/download/…` redirects, so a new release needs no site rebuild.

Opening the download panel requests the latest release from the public GitHub API and shows the firmware version from each label. If the release lacks a file, its button links to the release page. If the API is unavailable, the download links still work without version labels. The offline HTML skips the lookup.

## Assets

[App Grid](../README.md) is available under the [MIT license](../LICENSE).

See [credits.txt](public/assets/credits.txt) for the app, font and model notices. [model-source.zip](public/assets/model-source.zip) contains the original STEP file, Python conversion scripts, the renderer, poster export tool and the full GPLv3 license. Keep the credits, licenses and model source with the site.

## Optional LCD regeneration

The site ships with all pages. To regenerate extra/pages.mjs output, use the App Grid simulator as described in the app repository, with libpng available. Compile extra/render-pages.c with `-DGRID_MORE_LAYOUTS=1` in place of sim/main.c, without a second grid.c translation unit since the demo includes it directly. Include the app, sim, u8g2 and canvas simulator headers and link the usual simulator objects plus libpng. In a working folder with an empty pages/ directory and the five captured ss0.png through ss4.png files in public/assets/, run the resulting executable and then run `node extra/pages.mjs`. The script writes `public/assets/pages.js`. Copy `pages/start-5.png` through `pages/start-9.png` to `public/assets/ss5.png` through `ss9.png`. The capture files ss0.png through ss4.png remain unchanged.
