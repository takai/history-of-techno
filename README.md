# The History of Techno

An HTML presentation that explains the emergence and development of techno, from 1980s Detroit to the 2020s. It is a static site written in TypeScript. There is no backend, and there are no runtime dependencies.

## Running it

[mise](https://mise.jdx.dev/) manages the tools, including Node.js. The versions are in `mise.toml`.

```sh
mise install      # Node.js, hk, and pkl
npm install
npm run dev       # development server
npm run build     # type-check and build to dist/
npm run preview   # serve dist/ at http://localhost:4173
```

`dist/` uses relative paths, so any static HTTP server or GitHub Pages can host it. It does not work from a `file://` URL.

Navigate with the on-screen buttons, Left / Right, PageUp / PageDown, Home / End, or a horizontal swipe. Each slide has its own URL, such as `#lfo-lfo`.

## Content

| Path | Contents |
|---|---|
| `docs/techno-history-video-script.en.md` | Source script |
| `docs/script-mapping.md` | Generated map from script paragraphs to slides |
| `public/data/slides.json` | Chapters, map places, the style timeline, and all slides |
| `public/data/sources.json` | References and their verification status |
| `public/data/geo.json` | Coastlines and lakes from Natural Earth (public domain) |
| `src/types.ts` | The data model for these files |

The 67 slides follow the script's order: prologue, six chapters, epilogue. The narration is verbatim apart from two sentences addressed to the video's producers, which are listed in the mapping. Where two tracks share a passage in the script, it is divided between their slides.

### Editing slides

Edit `public/data/slides.json`. Paragraphs are plain text; `*asterisks*` mark italic titles, and HTML is never interpreted. If you change the narration, change the script as well, then run `npm run mapping` and `npm test`. The app and the tests both reject broken references and unsafe URLs.

### Track links

Set `track.youtubeUrl` to a URL of the form `https://www.youtube.com/watch?v=…`, and `track.linkNote` to its supplier and edition. Use only uploads from the artist, label, or rights holder, and check that the work and edition match. For YouTube's auto-generated "Topic" uploads, the description names the supplier and the ℗ owner. If nothing suitable exists, use `null` and give the reason in `unverified`; the button then reads "Track link unverified".

Each linked track also has an embedded YouTube player, built from the same URL. Check that the owner allows embedding. The player loads from YouTube (`youtube-nocookie.com`) when its slide opens, never autoplays, and is removed when you leave the slide. Some videos are blocked in some countries.

### Illustrations

Track slides without a player show a locator map in place of record artwork. To use artwork you have the rights to, put the file in `public/assets/images/` and set `track.artwork` to `assets/images/<file>`. The map returns if the image fails to load.

### Sources and rights

In `sources.json`, `status` is `verified` for online sources that the script used to check its statements, and `candidate` for books whose relevant pages have not been checked. `linkCheck` records whether the page responded on the `checkedOn` date; `blocked` means that the site refused an automated request or the connection could not be verified.

No audio files are included; music plays only through YouTube's player. You are responsible for confirming usage rights before publishing audio, artwork, or photographs.

## Tests

If mise is not activated in your shell, prefix commands with `mise exec --`, for example `mise exec -- npm test`.

```sh
npx playwright install chromium   # once
npm test                          # unit tests and script coverage
npm run test:coverage
npm run test:e2e                  # navigation and layout at 1920×1080, 1280×720, and 390×844
```

## Remaining verification

The last slide of the presentation lists every open point about track links and releases. In addition:

- The relevant pages of the core reading have not been checked.
- Sources marked `blocked` need to be opened by hand.
- Beatport's 2018 announcement of Melodic House & Techno is no longer online. A Mixmag report was added in its place.
- Slides cite sources by subject. Individual statements have not been checked again against each source.
