# Notes

- **What broke**: (1) `normalize_city` missed `CITY_ALIASES` on mixed-case inputs like `"Bangalore"` because it did not lowercase before lookup; (2) `min_years` selected `nums[-1]` (the max) instead of the smallest number, misclassifying `"0-2 yrs"` and `"1-3 years"`; (3) `dedupe` was case-sensitive on `(company, title, city)` and did not strip tracking query params (`utm_*`) from URLs.
- **What changed**: Fixed `normalize_city`, `min_years`, and `dedupe` in `jobfeed/feed.py` with defensive guards; added `search(jobs, city=None, role_contains=None, fresher_only=True)` and FastAPI `GET /jobs` (`jobfeed/api.py`) on `main`; on `frontend-track`, added static mobile-first UI (`index.html`, `styles.css`, `app.js`, `FRONTEND.md`) matching backend fresher/city/dedupe rules.
- **What was discarded / not implemented**: Authentication, database persistence, and pagination were omitted to stay within assessment scope; live hosting depends on enabling GitHub Pages for `frontend-track`.
