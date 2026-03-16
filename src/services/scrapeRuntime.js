const runtime = {
  running: false,
  lastScrapeTime: null,
  lastSuccessTime: null,
  lastRunSummary: {
    jobsScraped: 0,
    sourcesActive: 0,
    errors: []
  }
};

function isScrapeRunning() {
  return runtime.running;
}

function setScrapeRunning(value) {
  runtime.running = value;
}

function setLastScrapeSummary(summary = {}) {
  runtime.lastScrapeTime = new Date();

  if (!summary.failed) {
    runtime.lastSuccessTime = runtime.lastScrapeTime;
  }

  runtime.lastRunSummary = {
    jobsScraped: Number(summary.totalScraped || 0),
    sourcesActive: Number(summary.sourcesActive || 0),
    errors: Array.isArray(summary.errors) ? summary.errors : []
  };
}

function getScrapeRuntime() {
  return {
    running: runtime.running,
    lastScrapeTime: runtime.lastScrapeTime,
    lastSuccessTime: runtime.lastSuccessTime,
    lastRunSummary: runtime.lastRunSummary
  };
}

module.exports = {
  getScrapeRuntime,
  isScrapeRunning,
  setLastScrapeSummary,
  setScrapeRunning
};
