# Job Feed (`frontend-track` — Supplementary Frontend + Backend)

> **Official Backend Submission:** The [`main`](https://github.com/Anshu-312/job-feed-starter/tree/main) branch holds the official backend hiring-task submission (`jobfeed/feed.py`, `jobfeed/api.py`, and tests), deployed on Render at https://job-feed-starter-ccus.onrender.com/ ([API Docs](https://job-feed-starter-ccus.onrender.com/docs)). This `frontend-track` branch keeps the backend intact and adds a static, mobile-first frontend (**Pehla Kadam**) hosted via GitHub Pages at https://anshu-312.github.io/job-feed-starter/.

## What's Included

- **Static Frontend (`index.html`, `styles.css`, `app.js`)**: Mobile-first HTML5/CSS3/Vanilla JS job discovery UI that fetches `data/jobs.json`, mirrors the backend fresher/dedupe/city-normalization rules, sorts newest first, and supports combined role search + dynamic city filtering. See [FRONTEND.md](FRONTEND.md) for architecture and GitHub Pages deployment steps.
- **Backend Package (`jobfeed/feed.py`, `jobfeed/api.py`)**: Core cleaner, `search(jobs, city=None, role_contains=None, fresher_only=True)`, and FastAPI `GET /jobs` endpoint.

## Quick Start

### Run the static frontend locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in your browser.

### Run the backend tests and API

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
pytest -q
uvicorn jobfeed.api:app --reload
```

API example requests:

```bash
curl "http://127.0.0.1:8000/jobs"
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
curl "http://127.0.0.1:8000/jobs?fresher_only=false"
```

Interactive API docs are available at `http://127.0.0.1:8000/docs` while `uvicorn` is running.

## Known Limitations

- Both the static frontend and FastAPI service read the static `data/jobs.json` snapshot (325 fictional posts).
- No authentication, database persistence, or pagination is included.
