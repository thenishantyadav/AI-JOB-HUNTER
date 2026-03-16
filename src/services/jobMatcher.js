const { SKILLS, REQUIRED_KEYWORDS } = require("../config/jobSearchConfig");
const { parseExperienceYears } = require("./jobParsingServiceV2");

function normalize(value) {
  return String(value || "").toLowerCase();
}

function getSkillMatches(text) {
  const normalizedText = normalize(text);

  return SKILLS.filter((skill) => normalizedText.includes(normalize(skill)));
}

function containsRequiredKeyword(job) {
  const haystack = [job.title, job.metadata && job.metadata.descriptionSnippet]
    .filter(Boolean)
    .map(normalize)
    .join(" ");

  return REQUIRED_KEYWORDS.some((keyword) => haystack.includes(normalize(keyword)));
}

function isRelevantJob(job) {
  const relevantText = [job.title, job.metadata && job.metadata.descriptionSnippet]
    .filter(Boolean)
    .join(" ");
  const experienceYears = job.experienceYears ?? parseExperienceYears(job.experience);

  if (experienceYears !== null && experienceYears > 3) {
    return false;
  }

  return getSkillMatches(relevantText).length > 0 && containsRequiredKeyword(job);
}

module.exports = {
  getSkillMatches,
  isRelevantJob,
  parseExperienceYears
};
