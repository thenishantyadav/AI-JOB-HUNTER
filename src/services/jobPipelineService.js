const { isRelevantJob, getSkillMatches, parseExperienceYears } = require("./jobMatcher");
const { scoreJob, getMatchIndicator } = require("./jobScoringService");
const { saveJobs } = require("./jobRepository");
const { recommendResume } = require("./resumeMatcher");
const { sendBulkTelegramAlerts } = require("../notifications/telegramNotifierV2");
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
  const relevantText = [job.title, job.metadata && job.metadata.descriptionSnippet]
    .filter(Boolean)
    .join(" ");
  const score = scoreJob(job);

  return {
    ...job,
    experienceYears: job.experienceYears ?? parseExperienceYears(job.experience),
    skillMatches: getSkillMatches(relevantText),
    salary: job.salary || "Not disclosed",
    score,
    matchIndicator: getMatchIndicator(score),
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

  const jobsForAlerts = newJobs
    .filter((job) => job.score >= 40)
    .slice(0, 5);

  if (jobsForAlerts.length > 0) {
    await sendBulkTelegramAlerts(jobsForAlerts);
  }

  return {
    totalScraped: successfulResults.length,
    relevantJobs: relevantJobs.length,
    newJobs: newJobs.length,
    alertsSent: jobsForAlerts.length
  };
}

module.exports = {
  runJobDiscovery
};
