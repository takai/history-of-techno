# The History of Techno

An HTML presentation that explains the emergence and development of techno, from 1980s Detroit to the 2020s. It is a static site written in TypeScript. There is no backend, and there are no runtime dependencies. It opens in Japanese; English is available from the 文A button.

Published at <https://takai.github.io/history-of-techno/>. Each push to `main` runs the tests and then deploys the site (`.github/workflows/pages.yml`).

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
| `docs/techno-history-html-spec.md` | Specification |
| `public/data/slides.json` | Chapters, map places, the style timeline, and all slides |
| `public/data/ja.json` | Japanese text for `slides.json` |
| `public/data/sources.json` | References |
| `public/data/geo.json` | Coastlines and lakes from Natural Earth (public domain) |
| `src/types.ts` | The data model for these files |

The slides run from a prologue through six chapters to an epilogue. The chapters are one chronological narrative of 51 main tracks, ordered by original release, plus four comparison tracks.

### Editing slides

Edit `public/data/slides.json`. Paragraphs are plain text; `*asterisks*` mark italic titles, and HTML is never interpreted. Then run `npm test`. The app and the tests both reject broken references and unsafe URLs.

### Languages

`slides.json` holds the facts and the English text. `public/data/ja.json` replaces only strings, by entry ID and in the same shape, so years and chart results exist once. Links are shared too, unless `ja.json` gives its own `youtubeUrl` and `linkNote` for a video that is not available in Japan, as for "Firecracker". `terms` translates place and chart names, which recur throughout. Text without a translation appears in English. Interface wording is in `src/i18n.ts`.

If you change or add English text, update `ja.json` as well. `npm test` fails if a text has no Japanese entry, or if a translated paragraph differs from the English one in its years or quoted titles.

The language comes from `?lang=ja` or `?lang=en` in the address, then from the reader's last choice, which is kept in the browser, and is otherwise Japanese. The browser's own language setting is not used.

### Keeping the chronology

`npm test` fails if a main track's release year is earlier than that of a track before it, if a dated slide goes back in time, or if a slide falls outside its chapter's period. Set `track.releaseDate` (`YYYY-MM` or `YYYY-MM-DD`) only if the date is documented; it orders tracks within a year and appears on the slide as month and year. If you insert a main track, renumber `trackNumber`.

### Track links

Set `track.youtubeUrl` to a URL of the form `https://www.youtube.com/watch?v=…`, and `track.linkNote` to its supplier and edition. Use only uploads from the artist, label, or rights holder, and check that the work and edition match. For YouTube's auto-generated "Topic" uploads, the description names the supplier and the ℗ owner. A reissue, remaster, or compilation is acceptable if it contains the same recording; name a different mix in `track.edition`. Check that it plays in Japan, because an indexed page may be blocked or reserved for Premium members. A track with `null` shows a map and no link.

Each linked track also has an embedded YouTube player, built from the same URL. Check that the owner allows embedding. The player loads from YouTube (`youtube-nocookie.com`) when its slide opens and is removed when you leave the slide. Some videos are blocked in some countries.

The Autoplay switch in the header is off by default, and the browser remembers it. When it is on, a track starts once more than half of its player is visible. Slides with several players never autoplay, because YouTube allows only one autoplaying player per page. Browsers may still block playback until the reader has clicked or pressed a key, for example after opening a link to a slide directly.

### Chart results

A track's optional `chart` object holds its result on one national singles chart. `chart.year` is the year of the peak, not of the release; it is required. Each ID in `chart.sourceIds` must also be in the slide's `sourceIds`. The `commercial-milestones` slide collects these results automatically. Its `others` list is for awards and album sales. To mark peaks on a style timeline, list the slide IDs in `chartPeaks`.

### Illustrations

Track slides without a player show a locator map in place of record artwork. To use artwork you have the rights to, put the file in `public/assets/images/` and set `track.artwork` to `assets/images/<file>`. The map returns if the image fails to load.

### Sources and rights

`sources.json` holds citations only. A source with a `null` URL is cited without a link.

The presentation shows no verification status, warnings, or editorial notes, and the tests check this in both languages. If a nonessential detail cannot be supported, leave it out.

No audio files are included; music plays only through YouTube's player. You are responsible for confirming usage rights before publishing audio, artwork, or photographs.

## Tests

If mise is not activated in your shell, prefix commands with `mise exec --`, for example `mise exec -- npm test`.

```sh
npx playwright install chromium   # once
npm test                          # unit tests
npm run test:coverage
npm run test:e2e                  # navigation and layout at 1920×1080, 1280×720, and 390×844
```
