const Job = require("../database/models/Job");
const { sanitizeSalary } = require("./jobDataFormatterV2");
const {
  buildJobHash,
  estimateAnnualSalary,
  formatCompactCurrency
} = require("./jobMarketUtils");

const STATUS_ORDER = ["Saved", "Applied", "Interview", "Rejected", "Offer"];

function buildDashboardFilter(query = {}) {
  const filter = {};
  const minScore = Number(query.minScore);
  const maxExperience =
    query.maxExperience === undefined || query.maxExperience === null || query.maxExperience === ""
      ? 3
      : Number(query.maxExperience);
  const location = String(query.location || "").trim();

  if (!Number.isNaN(minScore) && minScore > 0) {
    filter.score = { $gte: minScore };
  }

  if (!Number.isNaN(maxExperience) && maxExperience >= 0) {
    filter.$or = [{ experienceYears: null }, { experienceYears: { $lte: maxExperience } }];
  }

  if (location) {
    filter.location = { $regex: location, $options: "i" };
  }

  return filter;
}

function normalizeStatusCounts(records = []) {
  const counts = STATUS_ORDER.reduce((accumulator, status) => {
    accumulator[status] = 0;
    return accumulator;
  }, {});

  for (const record of records) {
    if (counts[record._id] !== undefined) {
      counts[record._id] = record.count;
    }
  }

  return counts;
}

function buildFilterValues(query = {}) {
  return {
    minScore: query.minScore || "",
    maxExperience:
      query.maxExperience === undefined || query.maxExperience === null || query.maxExperience === ""
        ? "3"
        : query.maxExperience,
    location: query.location || ""
  };
}

async function saveJobs(jobs) {
  const newJobs = [];

  for (const job of jobs) {
    const jobHash = buildJobHash(job);
    const existingJob = await Job.findOne({
      $or: [
        { source: job.source, externalId: job.externalId },
        { jobHash }
      ]
    }).lean();

    const normalizedStatus = job.status || (job.applied ? "Applied" : "Saved");
    const applied = normalizedStatus !== "Saved";

    if (existingJob) {
      await Job.updateOne(
        { _id: existingJob._id },
        {
          $set: {
            externalId: job.externalId,
            jobHash,
            lastSeenAt: new Date(),
            postedTime: job.postedTime,
            postedAt: job.postedAt || existingJob.postedAt,
            location: job.location,
            experience: job.experience,
            experienceYears: job.experienceYears,
            salary: sanitizeSalary(job.salary),
            score: job.score,
            skills: job.skills || existingJob.skills || [],
            skillMatches: job.skillMatches || existingJob.skillMatches || [],
            matchIndicator: job.matchIndicator,
            metadata: job.metadata || existingJob.metadata,
            recommendedResume: job.recommendedResume || existingJob.recommendedResume,
            applied: existingJob.applied || applied,
            status: existingJob.status && existingJob.status !== "Saved" ? existingJob.status : normalizedStatus
          }
        }
      );
      continue;
    }

    const createdJob = await Job.create({
      ...job,
      jobHash,
      salary: sanitizeSalary(job.salary),
      status: normalizedStatus,
      applied,
      firstSeenAt: new Date(),
      lastSeenAt: new Date()
    });

    newJobs.push(createdJob.toObject());
  }

  return newJobs;
}

async function getSalaryAnalytics() {
  const salaries = (await Job.find({ salary: { $ne: "Not disclosed" } }, { salary: 1 }).lean())
    .map((job) => estimateAnnualSalary(job.salary))
    .filter((value) => value && Number.isFinite(value))
    .sort((left, right) => left - right);

  if (salaries.length === 0) {
    return {
      average: "Not disclosed",
      highest: "Not disclosed",
      median: "Not disclosed"
    };
  }

  const total = salaries.reduce((sum, value) => sum + value, 0);
  const median =
    salaries.length % 2 === 0
      ? Math.round((salaries[salaries.length / 2 - 1] + salaries[salaries.length / 2]) / 2)
      : salaries[Math.floor(salaries.length / 2)];

  return {
    average: formatCompactCurrency(Math.round(total / salaries.length)),
    highest: formatCompactCurrency(salaries[salaries.length - 1]),
    median: formatCompactCurrency(median)
  };
}

async function getTopSkills(limit = 10) {
  return Job.aggregate([
    { $unwind: "$skills" },
    { $group: { _id: "$skills", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: limit },
    { $project: { _id: 0, skill: "$_id", count: 1 } }
  ]);
}

async function getTopHiringCompanies(limit = 10) {
  return Job.aggregate([
    { $group: { _id: "$company", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: limit },
    { $project: { _id: 0, company: "$_id", count: 1 } }
  ]);
}

async function getSourceDistribution() {
  return Job.aggregate([
    { $group: { _id: "$source", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, source: "$_id", count: 1 } }
  ]);
}

async function getTopHiringLocations(limit = 10) {
  return Job.aggregate([
    { $match: { location: { $nin: ["", "Unknown"] } } },
    { $group: { _id: "$location", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: limit },
    { $project: { _id: 0, location: "$_id", count: 1 } }
  ]);
}

async function getAverageExperienceRequired() {
  const [result] = await Job.aggregate([
    { $match: { experienceYears: { $ne: null } } },
    { $group: { _id: null, average: { $avg: "$experienceYears" } } }
  ]);

  return result && result.average ? Number(result.average.toFixed(1)) : 0;
}

async function getStatusCounts() {
  const counts = await Job.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
  return normalizeStatusCounts(counts);
}

async function getDashboardStats() {
  return getDashboardStatsWithFilters({});
}

async function getDashboardStatsWithFilters(query = {}, runtime = null) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const filter = buildDashboardFilter(query);

  const [
    totalJobs,
    newJobsToday,
    statusCounts,
    latestJobs,
    salaryAnalytics,
    topSkills,
    topCompanies,
    sourceDistribution,
    topLocations,
    averageExperienceRequired
  ] = await Promise.all([
    Job.countDocuments(),
    Job.countDocuments({ createdAt: { $gte: todayStart } }),
    getStatusCounts(),
    Job.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
    getSalaryAnalytics(),
    getTopSkills(10),
    getTopHiringCompanies(10),
    getSourceDistribution(),
    getTopHiringLocations(10),
    getAverageExperienceRequired()
  ]);

  return {
    totalJobs,
    newJobsToday,
    appliedJobs: statusCounts.Applied + statusCounts.Interview + statusCounts.Offer,
    statusCounts,
    latestJobs,
    filters: buildFilterValues(query),
    analytics: {
      salary: salaryAnalytics,
      topSkills,
      topCompanies,
      sourceDistribution,
      topLocations,
      averageExperienceRequired
    },
    systemHealth: {
      lastScrapeTime: runtime && runtime.lastScrapeTime ? runtime.lastScrapeTime : null,
      jobsScraped: runtime && runtime.lastRunSummary ? runtime.lastRunSummary.jobsScraped : 0,
      sourcesActive: runtime && runtime.lastRunSummary ? runtime.lastRunSummary.sourcesActive : 0,
      errors: runtime && runtime.lastRunSummary ? runtime.lastRunSummary.errors : []
    }
  };
}

async function updateJobStatus(jobId, status) {
  const applied = status !== "Saved";

  return Job.findByIdAndUpdate(
    jobId,
    { $set: { status, applied } },
    { new: true, runValidators: true }
  ).lean();
}

async function markJobApplied(jobId, applied = true) {
  return updateJobStatus(jobId, applied ? "Applied" : "Saved");
}

async function getPendingEmailDigestJobs(limit = 2) {
  return Job.find({
    emailDigestSentAt: null
  })
    .sort({ createdAt: -1, score: -1 })
    .limit(limit)
    .lean();
}

async function getLatestJobs(limit = 2) {
  return Job.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

async function markJobsEmailed(jobIds) {
  if (!jobIds.length) {
    return;
  }

  await Job.updateMany(
    { _id: { $in: jobIds } },
    { $set: { emailDigestSentAt: new Date() } }
  );
}

module.exports = {
  getDashboardStats,
  getDashboardStatsWithFilters,
  getLatestJobs,
  getPendingEmailDigestJobs,
  getSourceDistribution,
  getStatusCounts,
  getTopHiringCompanies,
  getTopSkills,
  markJobApplied,
  markJobsEmailed,
  saveJobs,
  updateJobStatus
};
