const { env } = require("../config/env");
const {
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtml,
  loadHtml
} = require("./utils");

async function scrapeSearchTerm(searchTerm) {
  const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(
    searchTerm
  )}&location=${encodeURIComponent(env.searchLocation)}&geoId=&trk=public_jobs_jobs-search-bar_search-submit&start=0`;
  const html = await fetchHtml(url);
  const $ = loadHtml(html);
  const jobs = [];

  $(".base-card").each((index, element) => {
    const card = $(element);
    const link = cleanText(card.find("a.base-card__full-link").attr("href"));
    const title = cleanText(card.find("h3.base-search-card__title").text());
    const company = cleanText(card.find("h4.base-search-card__subtitle").text());
    const location = cleanText(card.find(".job-search-card__location").text());
    const postedTime = cleanText(card.find("time").attr("datetime") || card.find("time").text());

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "linkedin",
      externalId: buildExternalId("linkedin", link, `${title}-${company}-${index}`),
      title,
      company,
      location,
      link,
      postedTime,
      metadata: {
        searchTerm
      }
    });
  });

  return jobs;
}

const linkedinScraper = {
  name: "linkedin",
  async scrape() {
    const terms = buildSearchTerms(3);
    const results = await Promise.all(terms.map((term) => scrapeSearchTerm(term)));
    return results.flat();
  }
};

module.exports = {
  linkedinScraper
};
