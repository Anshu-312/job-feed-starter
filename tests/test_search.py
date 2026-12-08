import copy

from jobfeed.feed import fresher_feed, is_fresher, load, search


SAMPLE_JOBS = [
    {
        "id": "1",
        "title": "Data Analyst",
        "company": "Acme Labs",
        "city": "PUNE",
        "experience": "0-2 yrs",
        "posted_on": "2026-11-10",
        "url": "https://example.com/1",
    },
    {
        "id": "2",
        "title": "Senior Data Analyst",
        "company": "Beta Corp",
        "city": "Pune",
        "experience": "3-5 years",
        "posted_on": "2026-11-20",
        "url": "https://example.com/2",
    },
    {
        "id": "3",
        "title": "Frontend Developer",
        "company": "Quanta AI",
        "city": "bangalore",
        "experience": "Fresher",
        "posted_on": "2026-11-15",
        "url": "https://example.com/3",
    },
    {
        "id": "4",
        "title": "DATA ANALYST",
        "company": "Acme Labs",
        "city": "pune",
        "experience": "0-2 yrs",
        "posted_on": "2026-11-10",
        "url": "https://example.com/1?utm_source=feed",
    },
    {
        "id": "5",
        "title": "Business Analyst",
        "company": "Gamma Tech",
        "city": "Gurgaon",
        "experience": "1-3 years",
        "posted_on": "2026-11-25",
        "url": "https://example.com/5",
    },
]


def test_search_defaults_to_fresher_only():
    results = search(SAMPLE_JOBS)
    assert [j["id"] for j in results] == ["1", "3", "5"]
    assert all(is_fresher(j) for j in results)


def test_search_matches_dataset_fresher_feed():
    jobs = load("data/jobs.json")
    assert search(jobs) == fresher_feed(jobs)


def test_search_city_matching_and_aliases():
    assert [j["id"] for j in search(SAMPLE_JOBS, city="Pune")] == ["1"]
    assert [j["id"] for j in search(SAMPLE_JOBS, city="  pune  ")] == ["1"]
    assert [j["id"] for j in search(SAMPLE_JOBS, city="Bangalore")] == ["3"]
    assert [j["id"] for j in search(SAMPLE_JOBS, city="gurugram")] == ["5"]


def test_search_role_substring_and_case_insensitive():
    assert [j["id"] for j in search(SAMPLE_JOBS, role_contains="analyst")] == ["1", "5"]
    assert [j["id"] for j in search(SAMPLE_JOBS, role_contains="ANALYST")] == ["1", "5"]
    assert [j["id"] for j in search(SAMPLE_JOBS, role_contains="dev")] == ["3"]
    assert [j["id"] for j in search(SAMPLE_JOBS, role_contains="  ")] == ["1", "3", "5"]


def test_search_combined_filters():
    results = search(SAMPLE_JOBS, city="pune", role_contains="analyst")
    assert [j["id"] for j in results] == ["1"]


def test_search_fresher_only_false_includes_experienced_roles():
    results = search(
        SAMPLE_JOBS, city="Pune", role_contains="analyst", fresher_only=False
    )
    assert [j["id"] for j in results] == ["1", "2"]


def test_search_empty_results_and_empty_collection():
    assert search(SAMPLE_JOBS, city="Jaipur") == []
    assert search(SAMPLE_JOBS, role_contains="Astronaut") == []
    assert search([]) == []
    assert search((), city="Pune", role_contains="analyst") == []


def test_search_handles_missing_and_malformed_fields():
    messy = [
        {"title": "Junior Analyst", "city": "Pune", "experience": "Fresher"},
        {"title": "Mystery Role", "city": "Pune", "experience": None},
        {"title": "Bad Exp", "city": "Pune", "experience": "TBD"},
        {"city": "Pune", "experience": "0-1 years"},
        {"experience": "Fresher"},
    ]
    fresher_res = search(messy)
    assert len(fresher_res) == 3
    assert fresher_res[0]["title"] == "Junior Analyst"

    all_pune_analysts = search(
        messy, city="Pune", role_contains="analyst", fresher_only=False
    )
    assert len(all_pune_analysts) == 1
    assert all_pune_analysts[0]["title"] == "Junior Analyst"


def test_search_preserves_input_order_and_does_not_mutate_input():
    original = copy.deepcopy(SAMPLE_JOBS)
    results = search(original, fresher_only=False)
    assert [j["id"] for j in results] == ["1", "2", "3", "5"]
    assert original == SAMPLE_JOBS

    results[0]["title"] = "Mutated"
    assert original[0]["title"] == "Data Analyst"

