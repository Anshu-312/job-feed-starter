(() => {
  "use strict";

  const DATA_URL = "./data/jobs.json";

  const CITY_ALIASES = {
    bangalore: "Bengaluru",
    gurgaon: "Gurugram",
    delhi: "New Delhi",
    "navi mumbai": "Mumbai",
  };

  const TRACKING_PARAMS = new Set(["fbclid", "gclid", "mc_cid", "mc_eid", "ref"]);

  const state = {
    fresherJobs: [],
    filteredJobs: [],
    query: "",
    city: "",
  };

  const els = {
    totalCount: document.getElementById("total-count"),
    filtersForm: document.getElementById("filters-form"),
    searchInput: document.getElementById("search-input"),
    citySelect: document.getElementById("city-select"),
    clearButton: document.getElementById("clear-filters"),
    resultsSummary: document.getElementById("results-summary"),
    loadingState: document.getElementById("loading-state"),
    errorState: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    retryButton: document.getElementById("retry-button"),
    emptyState: document.getElementById("empty-state"),
    emptyMessage: document.getElementById("empty-message"),
    emptyClearButton: document.getElementById("empty-clear-button"),
    jobsList: document.getElementById("jobs-list"),
  };

  function cleanText(value) {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
  }

  function toTitleCase(text) {
    return text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  }

  function normalizeCity(city) {
    const c = cleanText(city);
    if (!c) {
      return "";
    }
    return CITY_ALIASES[c] || toTitleCase(c);
  }

  function minYears(experience) {
    if (typeof experience !== "string") {
      return null;
    }
    const e = experience.toLowerCase();
    if (e.includes("fresher") || e.includes("intern")) {
      return 0;
    }
    const nums = e.match(/\d+/g);
    if (!nums || nums.length === 0) {
      return null;
    }
    return Math.min(...nums.map((n) => Number.parseInt(n, 10)));
  }

  function isFresher(job) {
    const years = minYears(job && job.experience);
    return years !== null && years <= 1;
  }

  function canonicalUrl(rawUrl) {
    if (typeof rawUrl !== "string") {
      return "";
    }
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return "";
    }
    try {
      const parsed = new URL(trimmed);
      const keptParams = new URLSearchParams();
      for (const [key, value] of parsed.searchParams.entries()) {
        const lowerKey = key.toLowerCase();
        if (!lowerKey.startsWith("utm_") && !TRACKING_PARAMS.has(lowerKey)) {
          keptParams.append(key, value);
        }
      }
      const queryString = keptParams.toString();
      return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${parsed.pathname}${queryString ? `?${queryString}` : ""}`;
    } catch {
      return trimmed;
    }
  }

  function dedupe(jobs) {
    const seenKeys = new Set();
    const seenUrls = new Set();
    const output = [];

    for (const job of jobs) {
      if (!job || typeof job !== "object") {
        continue;
      }
      const companyKey = cleanText(job.company);
      const titleKey = cleanText(job.title);
      const cityKey = normalizeCity(job.city).toLowerCase();
      const hasComposite = Boolean(companyKey || titleKey || cityKey);
      const compositeKey = `${companyKey}\u0000${titleKey}\u0000${cityKey}`;
      const urlKey = canonicalUrl(job.url);

      if ((hasComposite && seenKeys.has(compositeKey)) || (urlKey && seenUrls.has(urlKey))) {
        continue;
      }
      if (hasComposite) {
        seenKeys.add(compositeKey);
      }
      if (urlKey) {
        seenUrls.add(urlKey);
      }
      output.push(job);
    }

    return output;
  }

  function prepareFresherFeed(rawJobs) {
    const deduped = dedupe(rawJobs);
    const eligible = [];

    for (const job of deduped) {
      if (!isFresher(job)) {
        continue;
      }
      eligible.push({
        ...job,
        city: normalizeCity(job.city),
      });
    }

    // Sort newest first by posted_on (ISO YYYY-MM-DD), preserving relative order on ties
    return eligible
      .map((job, index) => ({ job, index }))
      .sort((a, b) => {
        const dateA = typeof a.job.posted_on === "string" ? a.job.posted_on : "";
        const dateB = typeof b.job.posted_on === "string" ? b.job.posted_on : "";
        if (dateA !== dateB) {
          return dateB.localeCompare(dateA);
        }
        return a.index - b.index;
      })
      .map((entry) => entry.job);
  }

  function safeExternalUrl(rawUrl) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) {
      return null;
    }
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }

  function formatDate(isoDate) {
    if (typeof isoDate !== "string" || !isoDate.trim()) {
      return "Date unavailable";
    }
    const parsed = new Date(`${isoDate.trim()}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return isoDate;
    }
    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function populateCities(jobs) {
    const cities = Array.from(
      new Set(jobs.map((job) => job.city).filter((city) => Boolean(city)))
    ).sort((a, b) => a.localeCompare(b));

    els.citySelect.innerHTML = "";
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All cities";
    els.citySelect.appendChild(allOption);

    for (const city of cities) {
      const option = document.createElement("option");
      option.value = city;
      option.textContent = city;
      els.citySelect.appendChild(option);
    }
  }

  function filterJobs() {
    const targetCity = normalizeCity(state.city);
    const needle = cleanText(state.query);

    state.filteredJobs = state.fresherJobs.filter((job) => {
      if (targetCity && normalizeCity(job.city) !== targetCity) {
        return false;
      }
      if (needle && !cleanText(job.title).includes(needle)) {
        return false;
      }
      return true;
    });
  }

  function setViewState(mode) {
    els.loadingState.hidden = mode !== "loading";
    els.errorState.hidden = mode !== "error";
    els.emptyState.hidden = mode !== "empty";
    els.jobsList.hidden = mode !== "results";
  }

  function renderJobCard(job) {
    const item = document.createElement("li");
    item.className = "job-card";

    const top = document.createElement("div");
    top.className = "job-card-top";

    const titleRow = document.createElement("div");
    titleRow.className = "job-title-row";

    const title = document.createElement("h3");
    title.className = "job-title";
    title.textContent = job.title || "Untitled role";

    const expBadge = document.createElement("span");
    expBadge.className = "exp-badge";
    expBadge.textContent = job.experience || "Fresher";

    titleRow.append(title, expBadge);

    const company = document.createElement("p");
    company.className = "job-company";
    company.textContent = job.company || "Company not specified";

    const meta = document.createElement("p");
    meta.className = "job-meta";

    const citySpan = document.createElement("span");
    citySpan.className = "job-meta-item";
    citySpan.textContent = job.city || "Location flexible";

    const dateSpan = document.createElement("span");
    dateSpan.className = "job-meta-item";
    const timeEl = document.createElement("time");
    if (job.posted_on) {
      timeEl.dateTime = job.posted_on;
    }
    timeEl.textContent = `Posted ${formatDate(job.posted_on)}`;
    dateSpan.appendChild(timeEl);

    meta.append(citySpan, dateSpan);
    top.append(titleRow, company, meta);

    const footer = document.createElement("div");
    footer.className = "job-card-footer";

    const validHref = safeExternalUrl(job.url);
    if (validHref) {
      const link = document.createElement("a");
      link.className = "job-link";
      link.href = validHref;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute(
        "aria-label",
        `View ${job.title || "job"} at ${job.company || "company"} (opens in new tab)`
      );
      link.textContent = "View Job ";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      link.appendChild(arrow);
      footer.appendChild(link);
    } else {
      const unavailable = document.createElement("span");
      unavailable.className = "job-link-unavailable";
      unavailable.textContent = "Listing URL unavailable";
      footer.appendChild(unavailable);
    }

    item.append(top, footer);
    return item;
  }

  function updateSummary() {
    const total = state.fresherJobs.length;
    const shown = state.filteredJobs.length;
    const hasFilters = Boolean(state.city || state.query.trim());

    els.clearButton.disabled = !hasFilters;

    if (!hasFilters) {
      els.resultsSummary.textContent = `Showing all ${shown} fresher ${shown === 1 ? "job" : "jobs"} (newest first)`;
      return;
    }

    const parts = [];
    if (state.query.trim()) {
      parts.push(`matching "${state.query.trim()}"`);
    }
    if (state.city) {
      parts.push(`in ${state.city}`);
    }
    els.resultsSummary.textContent = `Showing ${shown} of ${total} fresher ${total === 1 ? "job" : "jobs"} ${parts.join(" ")}`;
  }

  function renderResults() {
    filterJobs();
    updateSummary();

    if (state.filteredJobs.length === 0) {
      els.jobsList.innerHTML = "";
      const hasFilters = Boolean(state.city || state.query.trim());
      els.emptyMessage.textContent = hasFilters
        ? "No fresher openings match your current search or city filter."
        : "No fresher openings are currently available in the dataset.";
      els.emptyClearButton.hidden = !hasFilters;
      setViewState("empty");
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const job of state.filteredJobs) {
      fragment.appendChild(renderJobCard(job));
    }
    els.jobsList.innerHTML = "";
    els.jobsList.appendChild(fragment);
    setViewState("results");
  }

  function clearFilters() {
    state.query = "";
    state.city = "";
    els.searchInput.value = "";
    els.citySelect.value = "";
    renderResults();
  }

  async function loadJobs() {
    setViewState("loading");
    els.resultsSummary.textContent = "Loading fresher opportunities...";
    els.totalCount.textContent = "—";

    try {
      const response = await fetch(DATA_URL, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error("Unexpected dataset format: expected a JSON array.");
      }

      state.fresherJobs = prepareFresherFeed(data);
      els.totalCount.textContent = String(state.fresherJobs.length);
      populateCities(state.fresherJobs);
      renderResults();
    } catch (err) {
      els.totalCount.textContent = "0";
      els.resultsSummary.textContent = "Could not load job listings.";
      els.errorMessage.textContent =
        err && err.message
          ? `Dataset failed to load (${err.message}). Ensure data/jobs.json is accessible over HTTP.`
          : "Dataset failed to load. Please try again.";
      setViewState("error");
    }
  }

  els.filtersForm.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  els.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value;
    renderResults();
  });

  els.citySelect.addEventListener("change", (event) => {
    state.city = event.target.value;
    renderResults();
  });

  els.clearButton.addEventListener("click", clearFilters);
  els.emptyClearButton.addEventListener("click", clearFilters);
  els.retryButton.addEventListener("click", loadJobs);

  loadJobs();
})();
