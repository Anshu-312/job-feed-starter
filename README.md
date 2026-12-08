# Job Feed — Beep Backend Assessment (`main`)

Python job-feed cleaner, search library, and FastAPI HTTP service over `data/jobs.json` (325 fictional job posts). This `main` branch is the official backend submission; a supplementary static frontend is published separately on [`frontend-track`](https://github.com/Anshu-312/job-feed-starter/tree/frontend-track).

## Project Overview

`jobfeed` reads `data/jobs.json`, cleans inconsistent city names and duplicate postings, determines fresher eligibility from experience text, and exposes both a reusable Python `search()` function and a FastAPI `GET /jobs` endpoint sorted newest first.

## Implementation

- **Original bug fixes (`jobfeed/feed.py`)**:
  - `normalize_city`: lowercases and trims input before checking `CITY_ALIASES` (`bangalore` -> `Bengaluru`, `gurgaon` -> `Gurugram`, `delhi` -> `New Delhi`, `navi mumbai` -> `Mumbai`), fixing mixed-case misses such as `"Bangalore"`.
  - `min_years`: extracts all integers and returns `min(...)` instead of `nums[-1]`, fixing `"0-2 yrs"` (`0`) and `"1-3 years"` (`1`).
  - `dedupe`: normalizes `(company, title, normalized_city)` case-insensitively and strips tracking query parameters (`utm_*`, `ref`, `fbclid`, `gclid`, `mc_cid`, `mc_eid`) from URLs via `_canonical_url`.
- **Search functionality (`jobfeed/feed.py`)**:
  - Signature: `search(jobs, city=None, role_contains=None, fresher_only=True)`.
  - Deduplicates first (matching `fresher_feed(jobs)`), preserves source ordering, handles missing/malformed fields defensively, and returns new dicts without mutating the input collection.
- **City, role, and fresher filters**:
  - `city`: case-insensitive, whitespace-trimmed matching with alias normalization.
  - `role_contains`: case-insensitive substring match against `title`.
  - `fresher_only`: defaults to `True` (`min_years <= 1`, `"fresher"`, or `"intern"`); `False` includes all experience levels.
- **FastAPI integration (`jobfeed/api.py`)**:
  - Loads and caches `data/jobs.json` once via `@lru_cache(maxsize=1)` and `Depends(get_jobs)`.
  - Exposes `GET /jobs` (`city`, `q` -> `role_contains`, `fresher_only`), returning JSON sorted newest first by `posted_on` descending.

## Technology Stack

- Python 3.10+
- [FastAPI](https://fastapi.tiangolo.com/) (`>=0.115.0`)
- [Uvicorn](https://www.uvicorn.org/) (`>=0.32.0`)
- [pytest](https://docs.pytest.org/) (`>=8.0.0`) & [httpx](https://www.python-httpx.org/) (`>=0.27.0`) for unit and API testing
- Static JSON dataset (`data/jobs.json`, 325 posts; 164 deduplicated fresher posts)

## Local Execution

Create and activate a virtual environment:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run tests:

```bash
pytest -q
```

Start the local API server:

```bash
uvicorn jobfeed.api:app --reload
```

Local Swagger UI is available at `http://127.0.0.1:8000/docs`.

## API Documentation

- **Live Base URL**: https://job-feed-starter-ccus.onrender.com/
- **Interactive Docs (Swagger UI)**: https://job-feed-starter-ccus.onrender.com/docs
- **OpenAPI Schema**: https://job-feed-starter-ccus.onrender.com/openapi.json

### `GET /jobs` Query Parameters

| Parameter | Type | Default | Description |
|---|---|---|---|
| `city` | string (optional) | `None` | Case-insensitive city filter with alias support |
| `q` | string (optional) | `None` | Case-insensitive substring filter on `title` |
| `fresher_only` | boolean | `true` | Restrict to fresher-eligible jobs (`0–1` min years) |

### Example Queries

```bash
curl "https://job-feed-starter-ccus.onrender.com/jobs"
curl "https://job-feed-starter-ccus.onrender.com/jobs?city=Pune"
curl "https://job-feed-starter-ccus.onrender.com/jobs?q=analyst"
curl "https://job-feed-starter-ccus.onrender.com/jobs?city=Pune&q=analyst"
curl "https://job-feed-starter-ccus.onrender.com/jobs?fresher_only=false"
```

## Deployment

- **Backend (Render)**: Deployed from `main` at https://job-feed-starter-ccus.onrender.com/ (configured via Render service settings using `requirements.txt`; no `render.yaml` or `Procfile` is stored in the repository). All verified endpoints (`/docs`, `/openapi.json`, `/jobs`, `/jobs?city=Pune`, `/jobs?q=analyst`, `/jobs?city=Pune&q=analyst`, `/jobs?fresher_only=false`) return `HTTP 200` (`164` fresher jobs total, `26` in Pune, `13` analysts, `1` Pune analyst, `231` deduplicated jobs with `fresher_only=false`). Note that Render free-tier instances can experience a cold-start delay after periods of inactivity.
- **Supplementary Frontend (GitHub Pages)**: Hosted separately from the `frontend-track` branch at https://anshu-312.github.io/job-feed-starter/.

## Known Limitations

- Reads a static JSON snapshot (`data/jobs.json`) cached in memory on first request; updating the file requires a process restart.
- No pagination, authentication, database persistence, or write endpoints are included.
