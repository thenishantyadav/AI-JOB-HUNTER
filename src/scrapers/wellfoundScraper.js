const {
  absoluteUrl,
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtmlWithBrowser,
  loadHtml
} = require("./utils");

async function scrapeSearchTerm(searchTerm) {
  const url = `https://wellfound.com/jobs?query=${encodeURIComponent(searchTerm)}`;
  const html = await fetchHtmlWithBrowser(url, 3500);
  const $ = loadHtml(html);
  const jobs = [];

  $("div[data-testid='StartupResult'], div[data-testid='job-listing'], .styles_component__UCLp3").each((index, element) => {
    const card = $(element);
    const titleLink = card.find("a[href*='/jobs/']").first();
    const link = absoluteUrl("https://wellfound.com", cleanText(titleLink.attr("href")));
    const title = cleanText(titleLink.text());
    const company = cleanText(card.find("a[href*='/company/'], [data-testid='company-name']").first().text());
    const location = cleanText(card.find("[data-testid='job-location'], .styles_location__rC9ic").first().text());
    const postedTime = cleanText(card.find("time").first().text());

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "wellfound",
      externalId: buildExternalId("wellfound", link, `${title}-${company}-${index}`),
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

const wellfoundScraper = {
  name: "wellfound",
  async scrape() {
    const jobs = [];

    for (const term of buildSearchTerms(2)) {
      jobs.push(...(await scrapeSearchTerm(term)));
    }

    return jobs;
  }
};

module.exports = {
  wellfoundScraper
};
