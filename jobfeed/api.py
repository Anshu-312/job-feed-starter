"""HTTP API exposing job search over the job-feed dataset."""
from functools import lru_cache
from pathlib import Path
from typing import Any, Optional

from fastapi import Depends, FastAPI

from jobfeed.feed import load, search

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"

app = FastAPI(title="Job Feed API", version="0.1.0")


@lru_cache(maxsize=1)
def get_jobs() -> tuple[dict[str, Any], ...]:
    """Load the job dataset once and cache it across requests."""
    return tuple(load(DATA_PATH))


@app.get("/jobs")
def get_jobs_endpoint(
    city: Optional[str] = None,
    q: Optional[str] = None,
    fresher_only: bool = True,
    jobs: tuple[dict[str, Any], ...] = Depends(get_jobs),
) -> list[dict[str, Any]]:
    """Search jobs by city, role substring, and fresher eligibility, newest first."""
    results = search(jobs, city=city, role_contains=q, fresher_only=fresher_only)
    return sorted(results, key=lambda j: j.get("posted_on") or "", reverse=True)

