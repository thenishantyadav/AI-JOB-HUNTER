const { env } = require("../config/env");
const { parseExperienceYears } = require("../services/jobMatcher");
const {
  absoluteUrl,
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtmlWithBrowser,
  loadHtml
} = require("./utils");

function extractExperience(text) {
  const cleaned = cleanText(text);

  if (!cleaned) {
    return "Not specified";
  }

  const rangeMatch = cleaned.match(/(\d+\s*(?:-|to)\s*\d+\s+years?)/i);
  if (rangeMatch) {
    return rangeMatch[1];
  }

  const plusMatch = cleaned.match(/(\d+\+?\s+years?)/i);
  if (plusMatch) {
    return plusMatch[1];
  }

  return "Not specified";
}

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
    const salary = cleanText(
      card.find("[data-testid='attribute_snippet_testid'], .salary-snippet, .estimated-salary").first().text()
    ) || "Not disclosed";
    const descriptionSnippet = cleanText(
      card.find("[data-testid='job-snippet'], .job-snippet, .underShelfFooter span").text()
    );
    const experience = extractExperience(descriptionSnippet);

    if (!title || !company || !link) {
      return;
    }

    jobs.push({
      source: "indeed",
      externalId: buildExternalId("indeed", link, `${title}-${company}-${index}`),
      title,
      company,
      location,
      experience,
      experienceYears: parseExperienceYears(experience),
      salary,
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
