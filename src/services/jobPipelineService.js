const { isRelevantJob, getSkillMatches } = require("./jobMatcher");
const { scoreJob, getMatchIndicator } = require("./jobScoringService");
const { saveJobs } = require("./jobRepository");
const { buildJobHash, extractSkills, parsePostedAt } = require("./jobMarketUtils");
const { extractSalary, parseExperience, parseExperienceYears } = require("./jobParsingServiceV2");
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
  const relevantText = [job.title, job.metadata && job.metadata.descriptionSnippet, job.experience, job.salary]
    .filter(Boolean)
    .join(" ");
  const score = scoreJob(job);
  const experience = job.experience && job.experience !== "Not specified" ? job.experience : parseExperience(relevantText);
  const experienceYears = job.experienceYears ?? parseExperienceYears(experience);
  const salary = job.salary && job.salary !== "Not disclosed" ? job.salary : extractSalary(relevantText);

  return {
    ...job,
    jobHash: buildJobHash(job),
    experience,
    experienceYears,
    postedAt: job.postedAt || parsePostedAt(job.postedTime),
    skills: extractSkills(relevantText),
    skillMatches: getSkillMatches(relevantText),
    salary,
    score,
    matchIndicator: getMatchIndicator(score),
    status: job.status || "Saved",
    recommendedResume: recommendResume(job)
  };
}

async function runJobDiscovery() {
  const successfulResults = [];
  const errors = [];
  let sourcesActive = 0;

  for (const scraper of SCRAPERS) {
    try {
      const scraperJobs = await scraper.scrape();
      if (scraperJobs.length > 0) {
        sourcesActive += 1;
      }
      successfulResults.push(...scraperJobs);
    } catch (error) {
      errors.push({
        source: scraper.name,
        message: error.message
      });
      console.error(`Scraper failed: ${scraper.name}`, error);
    }
  }

  const relevantJobs = successfulResults
    .filter(isRelevantJob)
    .map(enrichJob)
    .filter((job, index, allJobs) => {
      return (
        allJobs.findIndex((candidate) => {
          return candidate.externalId === job.externalId || candidate.jobHash === job.jobHash;
        }) === index
      );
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
    alertsSent: jobsForAlerts.length,
    sourcesActive,
    errors
  };
}

module.exports = {
  runJobDiscovery
};
