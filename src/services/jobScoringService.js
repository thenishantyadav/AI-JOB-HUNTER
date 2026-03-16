const SKILL_WEIGHTS = {
  "node.js": 30,
  backend: 20,
  javascript: 15,
  react: 10,
  python: 10,
  kafka: 15,
  sql: 10,
  elasticsearch: 10
};

function getMatchIndicator(score) {
  if (score >= 60) {
    return "High Match";
  }

  if (score >= 40) {
    return "Medium Match";
  }

  return "Low Match";
}

function scoreJob(job) {
  const haystack = [
    String(job.title || ""),
    String(job.metadata && job.metadata.descriptionSnippet ? job.metadata.descriptionSnippet : "")
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;

  Object.entries(SKILL_WEIGHTS).forEach(([skill, value]) => {
    if (haystack.includes(skill)) {
      score += value;
    }
  });

  if (String(job.location || "").toLowerCase().includes("remote")) {
    score += 10;
  }

  return Math.min(score, 100);
}

module.exports = {
  scoreJob,
  getMatchIndicator
};
