const { isRelevantJob, getSkillMatches } = require("./jobMatcher");
const { scoreJob } = require("./jobScoringService");
const { saveJobs } = require("./jobRepository");
const { recommendResume } = require("./resumeMatcher");
const { sendBulkTelegramAlerts } = require("../notifications/telegramNotifier");
const { linkedinScraper } = require("../scrapers/linkedinScraper");
const { naukriScraper } = require("../scrapers/naukriScraper");
const { indeedScraper } = require("../scrapers/indeedScraper");
const { wellfoundScraper } = require("../scrapers/wellfoundScraper");
const { instahyreScraper } = require("../scrapers/instahyreScraper");

const SCRAPERS = [
  linkedinScraper,
  naukriScraper,
  indeedScraper,
  wellfoundScraper,
  instahyreScraper
];

function enrichJob(job) {
  const skillMatches = getSkillMatches(job.title);

  return {
    ...job,
    skillMatches,
    score: scoreJob(job),
    recommendedResume: recommendResume(job)
  };
}

async function runJobDiscovery() {
  const successfulResults = [];

  for (const scraper of SCRAPERS) {
    try {
      const scraperJobs = await scraper.scrape();
      successfulResults.push(...scraperJobs);
    } catch (error) {
      console.error(`Scraper failed: ${scraper.name}`, error);
    }
  }

  const relevantJobs = successfulResults
    .filter(isRelevantJob)
    .map(enrichJob)
    .filter((job, index, allJobs) => {
      return allJobs.findIndex((candidate) => candidate.externalId === job.externalId) === index;
    })
    .sort((left, right) => right.score - left.score);

  const newJobs = await saveJobs(relevantJobs);

  if (newJobs.length > 0) {
    await sendBulkTelegramAlerts(newJobs);
  }

  return {
    totalScraped: successfulResults.length,
    relevantJobs: relevantJobs.length,
    newJobs: newJobs.length
  };
}

module.exports = {
  runJobDiscovery
};
