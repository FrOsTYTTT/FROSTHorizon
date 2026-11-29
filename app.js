const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const resultsList = document.querySelector("#resultsList");
const searchNotice = document.querySelector("#searchNotice");
const overviewText = document.querySelector("#overviewText");
const overviewStatus = document.querySelector("#overviewStatus");
const overviewSources = document.querySelector("#overviewSources");
const resultsQuery = document.querySelector("#resultsQuery");
const projectCard = document.querySelector("#projectCard");
const searchButton = searchForm?.querySelector('button[type="submit"]');

const params = new URLSearchParams(window.location.search);
const initialQuery = (params.get("q") || "").trim();
const isResultsPage = Boolean(resultsList && overviewText);
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

function showNotice(message, type = "info") {
  if (!searchNotice) return;
  searchNotice.textContent = message;
  searchNotice.dataset.type = type;
  searchNotice.hidden = false;
}

function isFrostProjectQuery(query) {
  return /\bfrost\s*(?:gpt|ai)\b|\bfrostgpt\b|\bfrostai\b/i.test(query);
}

function showProjectCard(query) {
  if (!projectCard) return;
  projectCard.hidden = !isFrostProjectQuery(query);
}

function renderResults(results) {
  resultsList.replaceChildren();
  if (!results.length) {
    const empty = document.createElement("p");
    empty.className = "empty-results";
    empty.textContent = "No results were found. Try a different search.";
    resultsList.append(empty);
    return;
  }
  for (const result of results) {
    const article = document.createElement("article");
    article.className = "search-result";
    const link = document.createElement("a");
    link.className = "result-title";
    link.href = result.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = result.title;
    const url = document.createElement("p");
    url.className = "result-url";
    url.textContent = result.url;
    const snippet = document.createElement("p");
    snippet.className = "result-snippet";
    snippet.textContent = result.content;
    article.append(link, url, snippet);
    resultsList.append(article);
  }
}

function renderOverviewSources(results) {
  overviewSources.replaceChildren();
  const label = document.createElement("span");
  label.className = "sources-label";
  label.textContent = "Sources:";
  overviewSources.append(label);
  results.slice(0, 4).forEach((result, index) => {
    const link = document.createElement("a");
    link.href = result.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = String(index + 1);
    link.setAttribute("aria-label", `Source ${index + 1}: ${result.title}`);
    overviewSources.append(link);
  });
}

async function runSearch(query) {
  searchInput.value = query;
  resultsQuery.textContent = `Results for “${query}”`;
  showProjectCard(query);
  overviewText.textContent = "FROSTAI is preparing an overview of your search...";
  overviewStatus.textContent = "GENERATING";
  showNotice("Searching the web...");
  resultsList.replaceChildren();
  if (searchButton) {
    searchButton.disabled = true;
    searchButton.textContent = "Searching...";
  }

  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Search failed. Please try again.");
    const results = Array.isArray(data.results) ? data.results : [];
    renderResults(results);
    showNotice(data.notice || (results.length ? `About ${results.length} web results` : "No results came back. Try another search."));
    if (!results.length) {
      overviewText.textContent = "There were not enough search results to create an overview. Try a different query.";
      overviewStatus.textContent = "NO SOURCES";
      return;
    }

    try {
      const overviewResponse = await fetch("/api/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, results: results.slice(0, 6) })
      });
      const overviewData = await overviewResponse.json().catch(() => ({}));
      if (!overviewResponse.ok) throw new Error(overviewData.error || "Overview is temporarily unavailable.");
      overviewText.textContent = overviewData.overview || "An overview could not be generated.";
      overviewStatus.textContent = "AI SUMMARY";
      renderOverviewSources(results);
    } catch (error) {
      overviewText.textContent = error.message || "FROSTAI Overview is temporarily unavailable.";
      overviewStatus.textContent = "UNAVAILABLE";
    }
  } catch (error) {
    showNotice(error.message || "Something went wrong. Please try again.", "error");
    overviewText.textContent = "FROSTAI could not prepare an overview because the search did not complete.";
    overviewStatus.textContent = "UNAVAILABLE";
  } finally {
    if (searchButton) {
      searchButton.disabled = false;
      searchButton.textContent = "Search";
    }
  }
}

if (searchForm && !isResultsPage) {
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (query) window.location.href = `results.html?q=${encodeURIComponent(query)}`;
  });
}

if (isResultsPage) {
  if (initialQuery) runSearch(initialQuery);
  else {
    showProjectCard("");
    overviewText.textContent = "Enter a search above to generate an AI overview.";
    overviewStatus.textContent = "READY";
  }
}