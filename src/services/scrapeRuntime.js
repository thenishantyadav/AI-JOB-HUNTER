let running = false;

function isScrapeRunning() {
  return running;
}

function setScrapeRunning(value) {
  running = value;
}

module.exports = {
  isScrapeRunning,
  setScrapeRunning
};
