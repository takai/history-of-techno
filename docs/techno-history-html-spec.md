# The History of Techno — HTML Presentation Specification

## 1. Purpose

Create an interactive HTML presentation that explains the emergence and development of techno through historical periods, geographical locations, and musical works.

Rather than building a conventional music discovery website or playlist, create the equivalent of a world history textbook that readers can work through while referring to actual recordings.

The intended audience is music listeners who have never studied techno systematically. The presentation is complete when a reader can understand the major figures, regions, musical styles, record labels, representative tracks, and relationships with other genres by viewing it from beginning to end.

## 2. Input

Use `techno-history-video-script.en.md` in the same directory as the authoritative content source.

The script contains:

- Opening, six main chapters, and closing
- 51 main tracks and four comparison tracks. They are numbered in the order of their original release. The additional numbers C01–C15 mark the examples of commercial circulation.
- Full narration
- Visual directions and listening notes
- A timeline of the emergence of subgenres
- References and sources

If this file cannot be found, ask the user to provide it rather than inventing content and proceeding with the implementation.

### 2.1 Content handling

Do not replace the narration with captions or short introductions. **Include the entire historical explanation as readable content in the presentation.**

Long paragraphs may be divided across multiple slides, provided that their historical content is preserved. Explanations common to several tracks may appear on comparison slides or adjacent explanatory slides. Do not present production directions or outstanding verification items as historical facts in the main text.

Treat outstanding verification items in the source as research tasks. Record them in `docs/research-status.md`; never show verification status, warnings, or editorial notes in the presentation. Omit a nonessential detail that cannot be supported, and do not present an unsupported claim as fact. Reliable secondary sources are acceptable. Specify the relevant edition whenever it is necessary to distinguish an original release, reissue, or remix.

### 2.2 Editorial principles

- Begin the history of techno in the narrow sense in 1980s Detroit.
- Do not create a separate prehistory of electronic music. Discuss Kraftwerk, YMO, Parliament, and similar artists only insofar as they help explain the musical influences on Detroit.
- Specify dates, regions, people, works, and record labels.
- Focus on established historical interpretations and facts supported by multiple reliable sources.
- Do not add opinions, conjecture, value judgments, or unsupported causal relationships with social conditions.
- Distinguish the emergence of a genre, the adoption of its name, and the period of its popularity.
- Do not indiscriminately classify House, Trance, Gabber, Jungle, Drum and Bass, and IDM as subgenres of techno.
- Avoid definitive statements about recent developments whose historical significance has not yet been established.
- Present all text in Japanese by default, with English as an optional second language. A button with the “文A” translation icon switches between them without leaving the slide, and the choice is remembered. Both languages state the same facts.
- Use a consistent, neutral, textbook-like register in both languages. Avoid ornamental language and rely on facts and logical explanations.
- Treat chart success as evidence of commercial reach, not of musical influence. Show the chart year separately from the original release year, and distinguish chart positions, album sales, and awards.
- Do not imply a common scale for positions in different countries, years, or charts. Do not confuse national singles charts with dance or physical-only charts.
- Distinguish techno from French House, Breakbeat Hardcore, Eurodance, Big Beat, Trance, and IDM. Do this through genre labels and concrete musical or historical description. Do not add sentences whose only point is that a work or genre is not techno, or that two genres are distinct.
- Preserve the original spelling of artist names, track titles, and label names.

## 3. Chapter structure

| Chapter | Period | Main topics |
|---|---|---|
| Prologue | — | Definition and historical scope of techno |
| 1 | 1980–1988 | Emergence in Detroit, musical roots, electronic instruments, exchanges with Chicago House, the Belleville Three |
| 2 | 1988–1990 | British rave culture, Bleep, first rave chart hits, opening of the Berlin Wall, early Hardcore, Detroit's second generation |
| 3 | 1991–1992 | Underground Resistance, Tresor, rave in the charts, Acid, Trance, Gabber, Jungle, Ambient Techno |
| 4 | 1993–1995 | Eurodance crossover, Dub and Minimal Techno, IDM, Drum and Bass, crossover of club music, Industrial, Drill 'n' Bass, Japanese techno |
| 5 | 1996–2003 | Big Beat, percussion-driven techno, French House, club music in the charts, Schranz, 2000s Minimal, digitization |
| 6 | 2004–2024 | Berlin clubs, exchanges with bass music, Melodic, recent Hard Techno developments, institutional recognition |
| Epilogue | — | Comprehensive timeline, historical summary, references |

The presentation is one chronological narrative:

- Main tracks appear in ascending order of original release year. Within a year, documented release months decide the order. Tracks known only by year are placed by context; do not invent dates for them.
- Dated history slides follow the same sequence. When a passage covers events years apart, divide it between slides.
- Chapters cover consecutive periods and may share only a boundary year. Explain parallel developments in different regions side by side within a period.
- Introduce each genre, artist, label, and scene when it first becomes relevant. Mention later reissues, chart results, and awards as later events.
- The introductory comparison tracks that show influences on Detroit are exempt. Comparison slides follow the latest work they compare.

## 4. User experience

Readers progress through the presentation one slide at a time, reading the full narrative explanation and accessing relevant musical works.

Design the interface as a presentation rather than a conventional long-form article. Allocate sufficient space for the text. When the content is long, divide it across slides or provide an explicit way to continue reading rather than truncating it.

Listening to tracks is optional. All historical content must remain understandable even when the music is unavailable.

## 5. Slide types

### 5.1 Title

- Title: The History of Techno
- Subtitle: From Detroit to the World
- Period: From the 1980s to the 2020s
- Start button

### 5.2 Chapter introduction

Display chapter number, date range, chapter title, and relevant city or region. Include a map when it helps explain historical geographical relationships.

### 5.3 Historical explanation

Explain historical background without requiring a specific musical work.

Examples: The Electrifying Mojo's radio show, the fall of the Berlin Wall, the 1988 compilation, electronic instruments, independent record labels, and production and distribution environments.

Include illustrations, maps, and timelines when appropriate. Give the text priority rather than reducing its size to accommodate illustrations.

### 5.4 Track presentation

As a rule, present each track on its own slide. Display:

- Original release year
- City and country of the production location or relevant scene
- Artist name
- Track title
- Record label
- Genre or historical role explained in this section
- Link to the track page
- Full explanatory text corresponding to the narration
- Listening notes, where supported by sources
- Links to references
- National chart result, where the script gives one, in secondary type below the release details

Do not confuse the location of a record label with the artist's base. Display both when necessary.

**The narration text is the most important element.** A slide containing only an artist and track title is not complete. An auxiliary comparison slide containing multiple tracks may rely on explanations on adjacent slides, provided that the slides work together as a coherent unit.

### 5.5 Comparison slides

Explain musical relationships between different styles.

Examples:

- Parliament, Kraftwerk, YMO, and Detroit Techno
- Chicago Acid House and European Acid Techno
- Detroit Techno and Minimal Techno
- Ambient Techno, Jungle / Drum and Bass, and Drill 'n' Bass
- Hard Techno of the 1990s and Hard Techno of the 2020s

When displaying several tracks together, identify their years, historical roles, and the musical characteristics being compared.

### 5.6 Timeline and summary

Display periods, regions, principal styles, and representative works together.

Do not depict genre formation as a single family tree. Where multiple lineages or exchanges exist, show relationships supported by sources. Do not introduce uncertain causal relationships through diagrams.

Keep the timeline of style formation separate from commercial milestones. The milestones slide lists chart results by national chart, and shows awards and album sales apart from them.

### 5.7 References

Organize references and sources from the script by chapter. Link to online sources. For books, include author, title, and publication year. Do not display verification status.

## 6. Screen specifications

### 6.1 Desktop track slide

Use the following information hierarchy as a starting point.

```text
 THE HISTORY OF TECHNO              Chapter 03 · 18 / 58
 ───────────────────────────────────────────────────────────
 1993 — BERLIN, GERMANY
 DUB TECHNO

 ┌─────────────────────┐   Basic Channel
 │                     │   Phylyps Trak
 │  Record artwork     │   Basic Channel · 1993
 │  or neutral visual  │
 │                     │   In 1993, releases by Basic Channel...
 └─────────────────────┘   (Full explanation from the script)
 [Open track on YouTube]   ...

                          Listen for: repetition and spatial effects
                          Sources: ...
 ───────────────────────────────────────────────────────────
 1980         1990         2000         2010         2024
 [Contents]                [Previous] [Next]     [Full screen]
```

The slide count in this example is not fixed. Display the actual count dynamically.

Use the left side for illustrations or track access and the right side for release information and the explanatory text. Give the text visual priority and ensure the left-hand illustration does not compromise readability. History-only slides may use the full width for text.

### 6.2 Visual design

- Black to charcoal backgrounds, white to light-gray text, restrained accent colors.
- Avoid excessive decoration, neon effects, and gradients. Aim for the visual character of a music documentary or record liner notes.
- Display the year, city, artist, and track title prominently according to their information hierarchy.
- Use a comfortable font size and line spacing for the Japanese and English text, and maintain a readable line length for longer passages.
- On desktop, use a layout suitable for a 16:9 presentation without allowing a fixed aspect ratio to clip text.
- On mobile, switch to a single-column layout and allow vertical scrolling so that the full text remains readable.
- Prefer illustrations with confirmed usage rights or supplied by the user. If they are unavailable, substitute neutral typography or year-and-city graphics. Do not use unrelated images.
- Do not add decorative text or badges that convey no necessary information.

## 7. Track pages and audio

Use YouTube as the reference destination for recorded music.

- Store the URL of an official public page from the artist, record label, or rights holder for each track.
- Provide a button that opens the external track page. Also embed the page's YouTube player, without autoplay, when the owner allows embedding. Do not download, extract, cache, convert, or redistribute the music.
- Register an official page URL only when the correct work and edition have been verified. Do not invent URLs or video IDs.
- Official reissues, remasters, and compilations are acceptable if they contain the relevant recording. Distinguish different recordings and remixes. A track without a link shows a map and no link control.
- Verify official links using page metadata such as the work's title, provider, and publisher.
- Offer optional local audio playback only if the user separately provides audio that they are authorized to use. Initially, there are no audio files.
- The user is responsible for confirming usage rights and publication conditions. Do not assume that a short playback duration eliminates licensing requirements.
- Do not autoplay. Opening an external page must be an explicit user action.
- Broken links or regional restrictions must not prevent readers from navigating the presentation.

## 8. Navigation

- Next and Previous buttons
- Jump to any chapter through the table of contents
- Current position (chapter and slide number / total slide count)
- Clickable historical timeline that can navigate to the first slide associated with a period
- Keyboard controls: Left / Right, PageUp / PageDown, Home / End
- Full-screen toggle
- Slide-specific deep links using URL hashes
- Restore the position from the URL on reload
- Return to the title slide if the hash is invalid
- Do not navigate beyond the first or last slide
- Do not interfere with normal keyboard interaction when links or inputs are focused

Distinguish historical timeline markers from the slide progress indicator.

## 9. Implementation

### 9.1 Technology stack

Build a static web application using HTML5, CSS, and JavaScript (ES modules). If the existing repository establishes a preferred structure, follow it. For a new project, do not require a backend, database, authentication, or external-service API keys. Keep dependencies to a minimum.

The application must run on a static HTTP server and use relative paths suitable for static hosting such as GitHub Pages.

### 9.2 Recommended file structure

```text
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   └── navigation.js
├── data/
│   ├── slides.json
│   └── sources.json
├── assets/
│   └── images/
├── tests/
├── techno-history-video-script.en.md
└── README.md
```

Separate the source script from presentation data. Do not hard-code large amounts of presentation content into HTML or JavaScript. Make it straightforward to add or update content.

### 9.3 Data model

The following is an example and may be extended as needed.

```json
{
  "id": "basic-channel-phylyps-trak",
  "type": "track",
  "chapter": 3,
  "title": "Dub Techno",
  "year": 1993,
  "location": {
    "city": "Berlin",
    "country": "Germany"
  },
  "track": {
    "artist": "Basic Channel",
    "title": "Phylyps Trak",
    "releaseYear": 1993,
    "label": "Basic Channel",
    "genre": ["Dub Techno"],
    "youtubeUrl": null,
    "artwork": null
  },
  "narration": [
    "In 1993, Mark Ernestus and Moritz von Oswald began releasing music as Basic Channel in Berlin.",
    "They combined the repetitive structures of techno with production techniques developed in Jamaican dub, including the use of bass frequencies, delay, and reverb."
  ],
  "listeningNotes": [
    "The structural role of repeated sounds and spatial effects"
  ],
  "sourceIds": ["goethe-techno-timeline", "basic-channel-history"]
}
```

Charted tracks have an optional `chart` object. `year` is the year of the peak. `weeksOnChart` and `weeksAtNumberOne` are separate optional fields.

```json
{
  "chart": {
    "country": "United Kingdom",
    "name": "Official Singles Chart",
    "peak": 7,
    "year": 1997,
    "sourceIds": ["S15"]
  }
}
```

This JSON illustrates the structure. The actual narration must preserve the full relevant passage from the source script. Record each source's ID, name, URL, and type in sources.json.

Validate that displayed URLs use permitted HTTP(S) schemes. Use safe attributes when opening external links in new tabs. Do not interpret arbitrary content as HTML or executable scripts when inserting it into the DOM.

## 10. Content conversion and verification

Before implementing, read the script and identify its chapters, sections, narration, tracks, comparison tracks, illustration directions, and sources.

Verify the following:

- All 51 main tracks and four comparison tracks are present. Works that are only mentioned in the narration do not count.
- Every narration paragraph, from the prologue to the epilogue, is represented on one or more slides.
- Dividing the text across slides preserves its historical context.
- Explanations associated with individual tracks are not incorrectly assigned to other tracks.
- Chapters 3 to 5 explain interactions between Jungle / Drum and Bass and IDM through Innerzone Orchestra's Bug in the Bassbin, Goldie, AFX, and Squarepusher. Do not incorrectly label Drum and Bass itself a subgenre of techno.
- References exist and are associated with the relevant content.
- Production notes are not mixed into factual historical explanations.
- Unverified release information and URLs are not fabricated.

Generate a mapping between each section of the script and its corresponding slide IDs. Make it possible to verify that all narration in the script has been included. Use as many slides as readable, complete narration needs.

## 11. Testing and acceptance criteria

Verify the completed implementation in a browser.

### Content

- The release years of the main tracks never decrease from the first slide to the last, and automated tests verify this.
- All six chapters, opening, closing, genre timeline, and references are accessible.
- Track information or comparison slides exist for all 55 musical works.
- The complete narration is readable in the UI. It has not been replaced with short summaries.
- Slide count, progress indicator, and chapter display are accurate.
- The completion report identifies links or release information that could not be verified.

### UI

- Test representative slides and the longest passages at 1920×1080, 1280×720, and a mobile viewport approximately 390px wide.
- Verify all slides for unintended text clipping, overlapping elements, horizontal overflow, or unreadable text.
- Navigation works with mouse, touch, and keyboard.
- Verify chapter navigation, deep links, reload behavior, and the first and last slide boundaries.
- Keyboard focus is visible.
- Fallbacks work when images or links are unavailable.
- Explanatory text remains visible regardless of whether illustrations or track links are available.

### Tests

Use the existing browser testing environment if available to automate checks of navigation, data completeness, link formats, and layout at each viewport width. Inspect the actual rendered screens as well; automated checks alone are not sufficient.

## 12. README and delivery

Include the following in README:

- Startup instructions, for example using a local static HTTP server
- How to edit slide data
- Chapter structure and how the narration has been incorporated
- How to replace official track-page links and illustrations
- How to verify sources and usage rights
- How to run tests
- Where the open research questions are recorded

The final deliverable must be a complete, runnable HTML presentation. Do not stop after implementing a few sample screens. Populate every chapter and track, and verify the presentation as a whole.

In the completion report, identify any changes to the specification made during implementation, unverified links, missing source materials, and items that could not be tested.
