const Job = require("../database/models/Job");

async function saveJobs(jobs) {
  const newJobs = [];

  for (const job of jobs) {
    const existingJob = await Job.findOne({
      source: job.source,
      externalId: job.externalId
    }).lean();

    if (existingJob) {
      await Job.updateOne(
        { _id: existingJob._id },
        {
          $set: {
            lastSeenAt: new Date(),
            postedTime: job.postedTime,
            location: job.location,
            experience: job.experience,
            experienceYears: job.experienceYears,
            salary: job.salary,
            score: job.score,
            matchIndicator: job.matchIndicator,
            metadata: job.metadata || existingJob.metadata,
            recommendedResume: job.recommendedResume || existingJob.recommendedResume
          }
        }
      );
      continue;
    }

    const createdJob = await Job.create({
      ...job,
      firstSeenAt: new Date(),
      lastSeenAt: new Date()
    });

    newJobs.push(createdJob.toObject());
  }

  return newJobs;
}

async function getDashboardStats() {
  return getDashboardStatsWithFilters({});
}

function buildDashboardFilter(query = {}) {
  const filter = {};
  const minScore = Number(query.minScore);
  const maxExperience = Number(query.maxExperience);
  const location = String(query.location || "").trim();

  if (!Number.isNaN(minScore) && minScore > 0) {
    filter.score = { $gte: minScore };
  }

  if (!Number.isNaN(maxExperience) && maxExperience >= 0) {
    filter.$or = [
      { experienceYears: null },
      { experienceYears: { $lte: maxExperience } }
    ];
  }

  if (location) {
    filter.location = {
      $regex: location,
      $options: "i"
    };
  }

  return filter;
}

async function getDashboardStatsWithFilters(query = {}) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const filter = buildDashboardFilter(query);

  const [totalJobs, newJobsToday, appliedJobs, latestJobs] = await Promise.all([
    Job.countDocuments(),
    Job.countDocuments({ createdAt: { $gte: todayStart } }),
    Job.countDocuments({ applied: true }),
    Job.find(filter).sort({ createdAt: -1 }).limit(50).lean()
  ]);

  return {
    totalJobs,
    newJobsToday,
    appliedJobs,
    latestJobs,
    filters: {
      minScore: query.minScore || "",
      maxExperience: query.maxExperience || "",
      location: query.location || ""
    }
  };
}

async function markJobApplied(jobId, applied = true) {
  return Job.findByIdAndUpdate(
    jobId,
    { $set: { applied } },
    { new: true }
  ).lean();
}

async function getPendingEmailDigestJobs(limit = 2) {
  return Job.find({
    emailDigestSentAt: null
  })
    .sort({ createdAt: -1, score: -1 })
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
  saveJobs,
  getDashboardStats,
  getDashboardStatsWithFilters,
  markJobApplied,
  getPendingEmailDigestJobs,
  markJobsEmailed
};
