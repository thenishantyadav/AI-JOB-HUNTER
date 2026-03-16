const { sendEmailDigest } = require("../notifications/emailNotifier");
const { getPendingEmailDigestJobs, markJobsEmailed } = require("./jobRepository");

async function runEmailDigest() {
  const jobs = await getPendingEmailDigestJobs(2);

  if (jobs.length === 0) {
    return {
      sent: false,
      count: 0
    };
  }

  const sent = await sendEmailDigest(jobs);

  if (!sent) {
    return {
      sent: false,
      count: jobs.length
    };
  }

  await markJobsEmailed(jobs.map((job) => job._id));

  return {
    sent: true,
    count: jobs.length
  };
}

module.exports = {
  runEmailDigest
};
