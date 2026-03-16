const { SKILLS } = require("../config/jobSearchConfig");

function normalize(value) {
  return String(value || "").toLowerCase();
}

function getSkillMatches(title) {
  const normalizedTitle = normalize(title);

  return SKILLS.filter((skill) => normalizedTitle.includes(normalize(skill)));
}

function isRelevantJob(job) {
  return getSkillMatches(job.title).length > 0;
}

module.exports = {
  getSkillMatches,
  isRelevantJob
};
