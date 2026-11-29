const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const resultsSection = document.querySelector("#resultsSection");
const resultsTitle = document.querySelector("#resultsTitle");
const searchNotice = document.querySelector("#searchNotice");
const resultsList = document.querySelector("#resultsList");

document.querySelector("#year").textContent = new Date().getFullYear();

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;

  resultsTitle.textContent = query;
  searchNotice.textContent =
    "FROST Horizon's search provider has not been connected yet. This is the first interface preview; live web results will be enabled after a provider and secure hosted connection are configured.";
  resultsList.replaceChildren();
  resultsSection.hidden = false;
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
});
