const cron = require("node-cron");

const { env } = require("../config/env");
const { runJobDiscovery } = require("../services/jobPipelineService");
const { runEmailDigest } = require("../services/emailDigestService");
const { isScrapeRunning, setScrapeRunning } = require("../services/scrapeRuntime");

async function executeJobRun(trigger) {
  if (isScrapeRunning()) {
    console.log(`Job run skipped for ${trigger}. Previous run is still active.`);
    return {
      skipped: true
    };
  }

  setScrapeRunning(true);

  try {
    console.log(`Starting job discovery via ${trigger}`);
    const result = await runJobDiscovery();
    console.log("Job discovery completed", result);
    return result;
  } catch (error) {
    console.error("Job discovery failed", error);
    return {
      failed: true,
      message: error.message
    };
  } finally {
    setScrapeRunning(false);
  }
}

function startJobScheduler() {
  cron.schedule(env.cronExpression, () => {
    executeJobRun("scheduler").catch((error) => {
      console.error("Unhandled scheduler failure", error);
    });
  });

  cron.schedule(env.emailDigestCron, () => {
    runEmailDigest().catch((error) => {
      console.error("Email digest failed", error);
    });
  });

  if (env.scrapeOnStart) {
    executeJobRun("startup").catch((error) => {
      console.error("Unhandled startup scrape failure", error);
    });
  }
}

module.exports = {
  executeJobRun,
  startJobScheduler
};
