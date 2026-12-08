"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}
_TRACKING_PARAMS = {"fbclid", "gclid", "mc_cid", "mc_eid", "ref"}


def load(path="data/jobs.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _clean_text(value):
    return value.strip().lower() if isinstance(value, str) else ""


def normalize_city(city):
    c = _clean_text(city)
    if not c:
        return ""
    return CITY_ALIASES.get(c, c.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    if not isinstance(experience, str):
        return None
    e = experience.lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return min(int(n) for n in nums) if nums else None


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job.get("experience"))
    return y is not None and y <= 1


def _canonical_url(url):
    if not isinstance(url, str):
        return ""
    u = url.strip()
    if not u:
        return ""
    parts = urlsplit(u)
    filtered_query = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if not k.lower().startswith("utm_") and k.lower() not in _TRACKING_PARAMS
    ]
    return urlunsplit(
        (
            parts.scheme.lower(),
            parts.netloc.lower(),
            parts.path,
            urlencode(filtered_query),
            "",
        )
    )


def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city or canonical URL)."""
    seen_keys, seen_urls, out = set(), set(), []
    for j in jobs:
        k = (
            _clean_text(j.get("company")),
            _clean_text(j.get("title")),
            normalize_city(j.get("city")).lower(),
        )
        canon_url = _canonical_url(j.get("url"))
        if (any(k) and k in seen_keys) or (canon_url and canon_url in seen_urls):
            continue
        if any(k):
            seen_keys.add(k)
        if canon_url:
            seen_urls.add(canon_url)
        out.append(j)
    return out


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter deduplicated jobs by city, role substring, and fresher eligibility."""
    target_city = normalize_city(city)
    needle = _clean_text(role_contains)

    results = []
    for j in dedupe(jobs):
        if fresher_only and not is_fresher(j):
            continue
        job_city = normalize_city(j.get("city"))
        if target_city and job_city != target_city:
            continue
        if needle and needle not in _clean_text(j.get("title")):
            continue
        results.append(dict(j, city=job_city) if "city" in j else dict(j))
    return results


def fresher_feed(jobs):
    return search(jobs, fresher_only=True)
