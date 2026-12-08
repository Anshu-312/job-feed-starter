# Notes

- **What broke**: (1) `normalize_city` missed `CITY_ALIASES` on mixed-case inputs like `"Bangalore"` because it did not lowercase before lookup; (2) `min_years` selected `nums[-1]` (the max) instead of the smallest number, misclassifying `"0-2 yrs"` and `"1-3 years"`; (3) `dedupe` was case-sensitive on `(company, title, city)` and did not strip tracking query params (`utm_*`) from URLs.
- **What changed**: Fixed `normalize_city`, `min_years`, and `dedupe` in `jobfeed/feed.py` with defensive guards for missing/malformed fields; added `search(jobs, city=None, role_contains=None, fresher_only=True)` in `jobfeed/feed.py`; added FastAPI `GET /jobs` (newest first, cached dataset) in `jobfeed/api.py`; added unit/API tests in `tests/test_search.py` and `tests/test_api.py`, plus `pyproject.toml`, `requirements.txt`, `README.md`, and `.gitignore`.
- **What was discarded / not implemented**: Frontend track (Backend track selected); live deployment, authentication, database persistence, and pagination were omitted to stay within assessment scope.

