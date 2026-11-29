const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const resultsSection = document.querySelector("#resultsSection");
const resultsTitle = document.querySelector("#resultsTitle");
const searchNotice = document.querySelector("#searchNotice");
const resultsList = document.querySelector("#resultsList");
const searchButton = searchForm.querySelector('button[type="submit"]');

document.querySelector("#year").textContent = new Date().getFullYear();

function showNotice(message, type = "info") {
  searchNotice.textContent = message;
  searchNotice.dataset.type = type;
  searchNotice.hidden = false;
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

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;

  resultsTitle.textContent = `Search results for ${query}`;
  document.body.classList.add("search-active");
  resultsSection.hidden = false;
  resultsList.replaceChildren();
  showNotice("Searching the web…");
  searchButton.disabled = true;
  searchButton.textContent = "Searching…";

  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Search failed. Please try again.");
    }

    renderResults(Array.isArray(data.results) ? data.results : []);
    showNotice(
      data.results?.length
        ? `Found ${data.results.length} web results. FROSTAI Overview™ is still being developed.`
        : "No results came back. Try another search."
    );
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showNotice(error.message || "Something went wrong. Please try again.", "error");
  } finally {
    searchButton.disabled = false;
    searchButton.innerHTML = 'Search <span aria-hidden="true">→</span>';
  }
});
