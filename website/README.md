# App Grid for Flipper Zero

[Live demo](https://grid.liuu.org/?lang=en) · [中文预览](https://grid.liuu.org/?lang=zh)

Try all 13 launcher layouts on a WebGL model. Icons, Compact, List, Cover and
Shelf start on original Flipper Zero screen captures. The other eight layouts,
268 additional browsing frames and 39 autoplay frames use the same C renderer
as the device. Tap the display to enlarge it.

## Local preview

Netlify runs `python3 website/build.py` and serves `website/dist/`. The build embeds the stylesheet, all three WOFF2 fonts and the initial language selection in the HTML, so the first frame does not depend on extra font or script requests. Chinese characters use the device’s system fonts.

Run these commands from `website/` with Python 3.9 or newer, then open [the local preview](http://127.0.0.1:8000/).

```sh
python3 build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

To make an offline HTML file that opens directly in a browser, run `python3 standalone.py`. It inlines the fonts, screenshots, model and notices. Browsers without WebGL 2 or gzip decompression can operate the same display on a pre-rendered case.

## Interaction

- The build embeds the 13 opening PNGs in the page. The viewer decodes them ahead of time and starts each flight with a decoded image. Extra browsing frames are decoded on demand.
- The preview cycles through all 13 layouts, one every 2.8 seconds. Each layout demonstrates three short button presses. Adjust `interval` and `stepTimes` in `public/main.js` to change the timing. Press P to pause or resume.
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

All LCD frames ship with the site. From the repository root, run
`bash sim/build.sh --site` with the [simulator prerequisites](../README.md#build),
Node.js, pkg-config and libpng installed. This builds the same model, renderer
and themes as the desktop simulator. It reads the five original qFlipper captures
and generates `public/layouts.js`, `public/assets/pages.js` and `ss5.png` through
`ss12.png`. No firmware SDK or C compiler is needed on Netlify.
