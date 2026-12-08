from fastapi.testclient import TestClient

from jobfeed.api import app
from jobfeed.feed import is_fresher, load, search

client = TestClient(app)


def test_get_jobs_default_fresher_sorted_newest_first():
    resp = client.get("/jobs")
    assert resp.status_code == 200
    data = resp.json()
    expected = sorted(
        search(load("data/jobs.json")),
        key=lambda j: j.get("posted_on") or "",
        reverse=True,
    )
    assert data == expected
    assert len(data) > 0
    assert all(is_fresher(j) for j in data)
    dates = [j["posted_on"] for j in data]
    assert dates == sorted(dates, reverse=True)


def test_get_jobs_city_only():
    resp = client.get("/jobs", params={"city": "bangalore"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) > 0
    assert all(j["city"] == "Bengaluru" for j in data)
    assert all(is_fresher(j) for j in data)


def test_get_jobs_role_only():
    resp = client.get("/jobs", params={"q": "analyst"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) > 0
    assert all("analyst" in j["title"].lower() for j in data)
    assert all(is_fresher(j) for j in data)


def test_get_jobs_combined_query():
    resp = client.get("/jobs", params={"city": "Pune", "q": "analyst"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) > 0
    assert all(j["city"] == "Pune" for j in data)
    assert all("analyst" in j["title"].lower() for j in data)
    assert all(is_fresher(j) for j in data)
    dates = [j["posted_on"] for j in data]
    assert dates == sorted(dates, reverse=True)


def test_get_jobs_fresher_only_false():
    fresher_resp = client.get("/jobs", params={"city": "Pune", "q": "analyst"})
    all_resp = client.get(
        "/jobs", params={"city": "Pune", "q": "analyst", "fresher_only": "false"}
    )
    assert fresher_resp.status_code == 200
    assert all_resp.status_code == 200
    fresher_data = fresher_resp.json()
    all_data = all_resp.json()
    assert len(all_data) > len(fresher_data)
    assert any(not is_fresher(j) for j in all_data)


def test_get_jobs_empty_results():
    resp = client.get("/jobs", params={"city": "Atlantis"})
    assert resp.status_code == 200
    assert resp.json() == []


def test_get_jobs_invalid_fresher_only_returns_422():
    resp = client.get("/jobs", params={"fresher_only": "notabool"})
    assert resp.status_code == 422

