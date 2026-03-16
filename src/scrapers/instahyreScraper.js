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
  const url = `https://www.instahyre.com/candidate/opportunities/?matching=false&searchQuery=${encodeURIComponent(searchTerm)}`;
  const html = await fetchHtmlWithBrowser(url, 3500);
  const $ = loadHtml(html);
  const jobs = [];

  $("div[data-cy='job-card'], div.opp-card").each((index, element) => {
    const card = $(element);
    const titleLink = card.find("a[href*='/job-']").first();
    const link = absoluteUrl("https://www.instahyre.com", cleanText(titleLink.attr("href")));
    const title = cleanText(card.find("h3, h4").first().text() || titleLink.text());
    const company = cleanText(card.find("[data-cy='company-name'], .company_name").first().text());
    const location = cleanText(card.find("[data-cy='job-location'], .location").first().text());
    const postedTime = cleanText(card.find("[data-cy='posted-time'], .posted-time").first().text());
    const descriptionSnippet = cleanText(card.text());

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "instahyre",
      externalId: buildExternalId("instahyre", link, `${title}-${company}-${index}`),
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

const instahyreScraper = {
  name: "instahyre",
  async scrape() {
    const jobs = [];

    for (const term of buildSearchTerms(2)) {
      jobs.push(...(await scrapeSearchTerm(term)));
    }

    return jobs;
  }
};

module.exports = {
  instahyreScraper
};
