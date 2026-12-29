# The History of Techno

An HTML presentation that explains the emergence and development of techno, from 1980s Detroit to the 2020s. It is a static site written in TypeScript. There is no backend, and there are no runtime dependencies. It opens in Japanese; English is available from the 文A button.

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
| `docs/script-mapping.md` | Generated map from script paragraphs, and from examples C01–C15, to slides |
| `docs/commercial-expansion-verification.md` | What was checked for each claim about examples C01–C15 |
| `public/data/slides.json` | Chapters, map places, the style timeline, and all slides |
| `public/data/ja.json` | Japanese text for the entries in both files |
| `public/data/sources.json` | References and their verification status |
| `public/data/geo.json` | Coastlines and lakes from Natural Earth (public domain) |
| `src/types.ts` | The data model for these files |

The slides follow the script's order: prologue, six chapters, epilogue. The chapters are one chronological narrative of 51 main tracks, ordered by original release, plus four comparison tracks. The script numbers the main tracks 01–51; the additional numbers C01–C15 mark the examples of commercial circulation. The narration is verbatim apart from two sentences addressed to the video's producers, which are listed in the mapping. Where two tracks share a passage in the script, it is divided between their slides.

### Editing slides

Edit `public/data/slides.json`. Paragraphs are plain text; `*asterisks*` mark italic titles, and HTML is never interpreted. If you change the narration, change the script as well, then run `npm run mapping` and `npm test`. The app and the tests both reject broken references and unsafe URLs.

### Languages

`slides.json` and `sources.json` hold the facts and the English text. `public/data/ja.json` replaces only text, by entry ID and in the same shape, so years, links, and chart results exist once. `terms` translates place and chart names, which recur throughout. Text without a translation appears in English. Interface wording is in `src/i18n.ts`.

If you change or add English text, update `ja.json` as well. `npm test` fails if a text has no Japanese entry, or if a translated paragraph differs from the English one in its years or quoted titles.

The language comes from `?lang=ja` or `?lang=en` in the address, then from the reader's last choice, which is kept in the browser, and is otherwise Japanese. The browser's own language setting is not used.

`docs/techno-history-video-script.ja.md` is the original Japanese script, with 36 tracks in their original order. The Japanese text reuses its wording where possible, but the file has not been updated to match the presentation.

### Keeping the chronology

`npm test` fails if a main track's release year is earlier than that of a track before it, if a dated slide goes back in time, or if a slide falls outside its chapter's period. Set `track.releaseDate` (`YYYY-MM` or `YYYY-MM-DD`) only if the date is documented; it orders tracks within a year and appears on the slide as month and year. `docs/commercial-expansion-verification.md` lists where the dates come from. If you insert a main track, renumber `trackNumber` and the script headings.

### Track links

Set `track.youtubeUrl` to a URL of the form `https://www.youtube.com/watch?v=…`, and `track.linkNote` to its supplier and edition. Use only uploads from the artist, label, or rights holder, and check that the work and edition match. For YouTube's auto-generated "Topic" uploads, the description names the supplier and the ℗ owner. If nothing suitable exists, use `null` and give the reason in `unverified`; the button then reads "Track link unverified".

Each linked track also has an embedded YouTube player, built from the same URL. Check that the owner allows embedding. The player loads from YouTube (`youtube-nocookie.com`) when its slide opens, never autoplays, and is removed when you leave the slide. Some videos are blocked in some countries.

### Chart results

A track's optional `chart` object holds its result on one national singles chart. `chart.year` is the year of the peak, not of the release; leave it out if it is unconfirmed. Each ID in `chart.sourceIds` must also be in the slide's `sourceIds`. The `commercial-milestones` slide collects these results automatically. Its `others` list is for awards and album sales. To mark peaks on a style timeline, list the slide IDs in `chartPeaks`.

### Illustrations

Track slides without a player show a locator map in place of record artwork. To use artwork you have the rights to, put the file in `public/assets/images/` and set `track.artwork` to `assets/images/<file>`. The map returns if the image fails to load.

### Sources and rights

In `sources.json`, `status` is `verified` for online sources used to check the script's statements, and `candidate` for books and pages whose content has not been checked. `linkCheck` records whether the page responded on the `checkedOn` date; `blocked` means that the site refused an automated request or the connection could not be verified.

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
- Sources marked `blocked` need to be opened by hand. They include both German chart pages, for U96 and for Paul & Fritz Kalkbrenner.
- Beatport's 2018 announcement of Melodic House & Techno is no longer online. A Mixmag report was added in its place.
- Slides cite sources by subject. Except for the claims in `docs/commercial-expansion-verification.md`, individual statements have not been checked again against each source.
