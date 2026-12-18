# Manjeet Singh Rathore — Personal Brand Site

A single-page static website for **Manjeet Singh Rathore, Integration Lead** — enterprise integration across TIBCO BWCE/BW5, Kafka, APIs, event-driven architecture and AWS/Kubernetes — and building toward AI engineering. Live at <https://rathore-manjeet.github.io/>.

The design is an editorial "monograph" on warm paper: Fraunces display type, Instrument Sans body text, a forest-and-marigold palette, and a hand-drawn **throughline** that connects the page's key sections like a signal path.

No build step, no framework, no external requests at runtime — just HTML, CSS, one small JS file, and self-hosted fonts.

## Preview locally

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>. (Serve over HTTP rather than opening the file directly, so the font preloads don't hit `file://` CORS restrictions.)

## Files

```
index.html              All page content + inline SVG figures + metadata
styles.css              Design tokens, layout, type, motion, responsive rules
main.js                 Mobile nav, footer year, tenure counter, throughline SVG builder
assets/
  favicon.svg           Mark (forest square, paper path, marigold node)
  fonts/                Self-hosted woff2 (latin subsets, variable)
    fraunces-latin-roman.woff2
    fraunces-latin-italic.woff2
    instrument-sans-latin-roman.woff2
    instrument-sans-latin-italic.woff2
```

## Editing content

All copy is plain HTML in `index.html`, organised by section:

| Section | Where | ID |
| --- | --- | --- |
| Hero (name, statement, intro, "Now" line) | `<section class="hero">` | `#top` |
| Selected work (3 plates with SVG figures) | `<section class="work">` | `#work` |
| About, Toolbox, Career path | `<section class="about">` | `#about` |
| Next: AI engineering (thesis, Fig. 4 bridge, "Learning now" ledger) | `<section class="next">` | `#next` |
| Certifications & Education | `<section class="credentials">` | `#certifications` |
| Contact band | `<section class="contact">` | `#contact` |

Each work plate is an `<article class="plate">`. Add `plate--flip` to alternate the figure to the right. To swap a schematic for a real screenshot, replace the `<svg class="diagram">…</svg>` inside `.plate-mat` with an `<img>` and update the `<figcaption>`.

### Positioning: Integration Lead today, AI engineer next

The site leads with platform-agnostic integration leadership; TIBCO stays where it is factual (summary text, stack lines, career timeline, certification, diagram labels). The **Next** section is deliberately modest: "Learning now" rows are marked in progress and nothing claims finished proficiency.

- To update what you are learning, edit the `<dt>` / `<dd>` pairs inside `.learning-list` in `index.html` (and the matching "Next" line in the hero and the AI row in the Toolbox).
- When a learning topic turns into a shipped project, add it as a new `<article class="plate">` under Work (with the next Fig. number) and link to it from the Next section.
- Once two or three real AI projects are on the page, promote the positioning: update the hero statement, `Next` heading, `<title>` / meta description and the JSON-LD `jobTitle` / `knowsAbout`.

Contact details live in the hero email button, the contact band, and the footer. Phone number is intentionally not published.

### Experience tenure

The duration is computed at page open from **March 2015** (the start of the first role in the Career path timeline) and written as whole years + months — e.g. `11 years 9 months` — into every `[data-tenure]` element:

- Hero intro: `<span data-tenure>Eleven years</span> across retail…`
- About opening: `with <span data-tenure>more than eleven years</span> spent connecting…`

The static text inside those spans is the no-JavaScript fallback; keep it as a true general phrase. To move the start date, edit `TENURE_START_YEAR` / `TENURE_START_MONTH` at the top of `main.js`. The same script bumps the `11+ years` badge in the meta description, OG description and JSON-LD to the computed whole years; the static HTML keeps `11+ years` because link-preview crawlers do not run JavaScript.

## Design system

Tokens live at the top of `styles.css`:

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#F5E6D3` | Page background |
| `--milk` | `#FFF8EF` | Figures, toolbox panel, mobile menu |
| `--ink` | `#2B211B` | Headings, body text |
| `--ink-soft` | `#5D4C41` | Secondary text |
| `--forest` | `#1C4638` | Links, buttons, contact band, diagrams |
| `--forest-deep` | `#143328` | Button hover |
| `--marigold` | `#E8A33D` | Highlights, nodes, bullets |

- **Display:** Fraunces (variable, weights 100–900, roman + italic), used with `opsz`, `SOFT`, and `WONK` variation settings.
- **Body/UI:** Instrument Sans (variable, 400–700).
- **Monospace:** system stack, used only for real technical strings (stack lines).

### Motion & accessibility

- Hero headline reveals once on load; the throughline draws as you scroll (nodes light up when reached). Everything is disabled or shown statically under `prefers-reduced-motion: reduce`.
- The throughline is hidden below 960px; mobile gets the same layout without the rail.
- Semantic landmarks, skip link, visible keyboard focus, `aria-expanded` mobile menu with Escape/outside-click close.
- Body text meets WCAG AA contrast on its backgrounds.

### Throughline (`main.js`)

- Nodes are read from elements marked `data-node` inside `<main>` (add `data-node-center` to align to the element's vertical centre).
- Geometry is measured from `.rail` (the left-rail placeholder) and rebuilt on resize / font load via `ResizeObserver`.
- The stroke fades from forest to pale marigold where it enters the dark contact band.
- Without JavaScript the page is fully readable; only the throughline and mobile menu toggle are omitted.

## Deploying

### GitHub Pages

1. Push this folder to `main` of the **`rathore-manjeet.github.io`** repository (a GitHub *user site*, served at the domain root).
2. Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The site appears at `https://rathore-manjeet.github.io/`. All asset paths are relative, so it works at the root with no path prefix.

### Netlify / Vercel

Import the repository, leave the build command empty and set the publish/output directory to `.` (root).

### After going live

- Add a social card: export a 1200×630 PNG to `assets/og-image.png`, then add an absolute `og:image` (and optional `og:url`) meta tag in `index.html`; `og:image` is currently left as a comment placeholder.
- Optional: point a custom domain at the host and update the `og:image` URL accordingly.

## Credits

Typefaces: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), both under the SIL Open Font License.
