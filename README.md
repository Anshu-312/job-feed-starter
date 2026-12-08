# Job Feed (Backend Track)

Python job-feed cleaner and FastAPI search service over `data/jobs.json` (325 fictional job posts).

## Overview

- `jobfeed/feed.py`: loads `data/jobs.json`, normalizes city names/aliases, determines fresher eligibility (`<= 1` minimum required years, or `"Fresher"`/`"Internship"`), deduplicates posts (case-insensitive `(company, title, city)` and canonical URLs without tracking query parameters), and exposes `search(jobs, city=None, role_contains=None, fresher_only=True)`.
- `jobfeed/api.py`: FastAPI application exposing `GET /jobs` backed by `jobfeed.feed.search()`, caching the dataset in memory and returning JSON sorted newest first (`posted_on` descending).

## Search Function

```python
search(jobs, city=None, role_contains=None, fresher_only=True)
```

- `city`: case-insensitive, whitespace-trimmed city filter with alias normalization (e.g., `bangalore` -> `Bengaluru`, `gurgaon` -> `Gurugram`, `delhi` -> `New Delhi`, `navi mumbai` -> `Mumbai`).
- `role_contains`: case-insensitive substring match against `title`.
- `fresher_only`: defaults to `True` (0–1 minimum years); set to `False` to include all experience levels.
- Preserves input ordering and does not mutate the input collection.

## HTTP Endpoint

`GET /jobs`

Query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `city` | string (optional) | `None` | Filter by city (aliases and case handled) |
| `q` | string (optional) | `None` | Case-insensitive substring filter on `title` |
| `fresher_only` | boolean | `true` | Restrict to fresher-eligible jobs |

Example requests:

```bash
curl "http://127.0.0.1:8000/jobs"
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
curl "http://127.0.0.1:8000/jobs?fresher_only=false"
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst&fresher_only=false"
```

## Setup and Local Development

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

Start the API server:

```bash
uvicorn jobfeed.api:app --reload
```

Interactive API docs are available at `http://127.0.0.1:8000/docs` while the server is running.

## Known Limitations

- Reads a static JSON file (`data/jobs.json`) cached in memory on first request; changes to the file on disk require a process restart.
- No pagination, sorting parameter overrides, authentication, or write endpoints are included.
