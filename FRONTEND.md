# Frontend — Pehla Kadam (Supplementary Track)

Static, mobile-first fresher job discovery web page built with HTML5, CSS3, and Vanilla JavaScript on the `frontend-track` branch.

> Note: The official backend assessment submission lives on the `main` branch (`jobfeed/feed.py` and `jobfeed/api.py`). This frontend is a supplementary static extension that runs independently without requiring the backend server.

## Architecture

- [index.html](index.html): Semantic page shell with accessible form labels, live status regions, loading/empty/error states, and job listing grid.
- [styles.css](styles.css): Mobile-first responsive stylesheet using system fonts, high-contrast neutral surfaces, >= 44px touch targets, and visible keyboard focus indicators.
- [app.js](app.js): Client-side loader, deduplicator, fresher eligibility filter, city normalizer, search engine, and DOM renderer.
- [data/jobs.json](data/jobs.json): Shared 325-post dataset fetched directly at runtime via `fetch("./data/jobs.json")`.

## Dataset Loading and Business Logic Parity

`app.js` reproduces the core semantics of `jobfeed/feed.py` and `jobfeed/api.py`:

1. **Deduplication (`dedupe`)**: Collapses duplicate listings sharing case-insensitive `(company, title, normalizedCity)` or canonical URLs (stripping `utm_*` and common tracking parameters such as `ref`, `fbclid`, `gclid`, `mc_cid`, `mc_eid`).
2. **Fresher eligibility (`minYears` / `isFresher`)**:
   - Returns `0` when `experience` contains `"fresher"` or `"intern"`.
   - Otherwise extracts numeric values and takes the **minimum** number (e.g., `"0-2 yrs"` -> `0`, `"1-3 years"` -> `1`, `"3-5 years"` -> `3`).
   - Marks jobs eligible when minimum years is `0` or `1`, safely excluding missing or malformed values.
3. **City normalization (`normalizeCity`)**: Trims whitespace, lowercases for lookup against `CITY_ALIASES` (`bangalore` -> `Bengaluru`, `gurgaon` -> `Gurugram`, `delhi` -> `New Delhi`, `navi mumbai` -> `Mumbai`), and title-cases other cities. City dropdown options are generated dynamically from eligible jobs.
4. **Search, filtering, and sorting**:
   - Case-insensitive substring match against `title`.
   - Combined `city` + title search filtering without mutating the loaded fresher array.
   - Sorted newest first by `posted_on` descending (preserving input order on date ties).

## Running Locally

Because browsers restrict `fetch("./data/jobs.json")` on `file://` URLs, serve the repository root over HTTP:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Deployment (GitHub Pages)

- **Live URL**: https://anshu-312.github.io/job-feed-starter/
- **Source**: Branch `frontend-track`, folder `/ (root)` on `Anshu-312/job-feed-starter`.
- **Verified**: Homepage returns `HTTP 200`, `./data/jobs.json` returns `HTTP 200`, all `164` fresher job cards render newest first, and city + role search filters work without console errors.

To reconfigure or redeploy via GitHub Pages:

1. Push updates to the `frontend-track` branch.
2. Under **Settings -> Pages**, keep **Deploy from a branch** set to `frontend-track` and `/ (root)`.

## Known Limitations

- Static client-side feed: filters only fresher-eligible jobs (matching the assignment prompt) and does not expose a toggle for experienced roles.
- Requires an HTTP server (`localhost` or GitHub Pages) for `fetch("./data/jobs.json")` to succeed.
- No pagination or saved-jobs persistence across page reloads.
