const { env } = require("../config/env");
const {
  absoluteUrl,
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtmlWithBrowser,
  loadHtml
} = require("./utils");

async function scrapeSearchTerm(searchTerm) {
  const url = `https://${env.searchCountry}.indeed.com/jobs?q=${encodeURIComponent(
    searchTerm
  )}&l=${encodeURIComponent(env.searchLocation)}`;
  const html = await fetchHtmlWithBrowser(url);
  const $ = loadHtml(html);
  const jobs = [];

  $("div.job_seen_beacon, div.slider_container .slider_item").each((index, element) => {
    const card = $(element);
    const titleLink = card.find("a.jcs-JobTitle, h2.jobTitle a");
    const link = absoluteUrl(`https://${env.searchCountry}.indeed.com`, cleanText(titleLink.attr("href")));
    const title = cleanText(titleLink.text());
    const company = cleanText(card.find("[data-testid='company-name']").text());
    const location = cleanText(card.find("[data-testid='text-location']").text());
    const postedTime = cleanText(card.find("[data-testid='myJobsStateDate'], .date").text());

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "indeed",
      externalId: buildExternalId("indeed", link, `${title}-${company}-${index}`),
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

const indeedScraper = {
  name: "indeed",
  async scrape() {
    const terms = buildSearchTerms(2);
    const jobs = [];

    for (const term of terms) {
      jobs.push(...(await scrapeSearchTerm(term)));
    }

    return jobs;
  }
};

module.exports = {
  indeedScraper
};
