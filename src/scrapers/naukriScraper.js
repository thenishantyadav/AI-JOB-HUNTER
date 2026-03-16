const { env } = require("../config/env");
const { extractSalary, parseExperience, parseExperienceYears } = require("../services/jobParsingServiceV2");
const {
  absoluteUrl,
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtmlWithBrowser,
  loadHtml
} = require("./utils");

async function scrapeSearchTerm(searchTerm) {
  const url = `https://www.naukri.com/${encodeURIComponent(searchTerm).replace(/%20/g, "-")}-jobs-in-${encodeURIComponent(
    env.searchLocation
  ).replace(/%20/g, "-")}`;
  const html = await fetchHtmlWithBrowser(url);
  const $ = loadHtml(html);
  const jobs = [];

  $("article.jobTuple, div.styles_job-listing-container__OCfZC").each((index, element) => {
    const card = $(element);
    const titleLink = card.find("a.title, a.styles_jhc__jdTitle");
    const link = absoluteUrl("https://www.naukri.com", cleanText(titleLink.attr("href")));
    const title = cleanText(titleLink.text());
    const company = cleanText(card.find("a.comp-name, a.styles_company-name__MvqAI").text());
    const location = cleanText(card.find(".locWdth, span.styles_locWdth__F8oNH").text());
    const postedTime = cleanText(card.find(".job-post-day, span.job-post-day").text());
    const descriptionSnippet = cleanText(
      card.find(".job-desc, .styles_job-desc-container__txpYf, .tags-gt").text() || card.text()
    );

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "naukri",
      externalId: buildExternalId("naukri", link, `${title}-${company}-${index}`),
      title,
      company,
      location,
      experience: parseExperience(descriptionSnippet),
      experienceYears: parseExperienceYears(descriptionSnippet),
      salary: extractSalary(descriptionSnippet),
      link,
      postedTime,
      metadata: {
        searchTerm,
        descriptionSnippet
      }
    });
  });

  return jobs;
}

const naukriScraper = {
  name: "naukri",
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
  naukriScraper
};
