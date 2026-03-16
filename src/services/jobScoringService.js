const { SKILLS } = require("../config/jobSearchConfig");

function scoreJob(job) {
  const title = String(job.title || "").toLowerCase();
  const company = String(job.company || "").toLowerCase();
  const location = String(job.location || "").toLowerCase();

  let score = 0;

  SKILLS.forEach((skill) => {
    if (title.includes(skill.toLowerCase())) {
      score += 20;
    }
  });

  if (title.includes("senior")) {
    score += 5;
  }

  if (title.includes("staff") || title.includes("principal")) {
    score += 8;
  }

  if (location.includes("remote")) {
    score += 10;
  }

  if (company.includes("stealth")) {
    score -= 5;
  }

  return Math.min(score, 100);
}

module.exports = {
  scoreJob
};
