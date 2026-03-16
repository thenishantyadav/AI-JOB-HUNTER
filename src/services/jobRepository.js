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
            metadata: job.metadata || existingJob.metadata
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
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [totalJobs, newJobsToday, appliedJobs, latestJobs] = await Promise.all([
    Job.countDocuments(),
    Job.countDocuments({ createdAt: { $gte: todayStart } }),
    Job.countDocuments({ applied: true }),
    Job.find().sort({ createdAt: -1 }).limit(25).lean()
  ]);

  return {
    totalJobs,
    newJobsToday,
    appliedJobs,
    latestJobs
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
  markJobApplied,
  getPendingEmailDigestJobs,
  markJobsEmailed
};
