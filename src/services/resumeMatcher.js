const { RESUMES } = require("../config/resumeConfig");

function normalize(value) {
  return String(value || "").toLowerCase();
}

function recommendResume(job) {
  const haystack = [job.title, job.company, job.location].map(normalize).join(" ");

  let bestMatch = null;

  for (const resume of RESUMES) {
    const matchCount = resume.keywords.filter((keyword) => haystack.includes(normalize(keyword))).length;

    if (!bestMatch || matchCount > bestMatch.matchCount) {
      bestMatch = {
        key: resume.key,
        label: resume.label,
        path: resume.path,
        matchCount
      };
    }
  }

  if (!bestMatch || bestMatch.matchCount === 0) {
    return {
      key: RESUMES[0].key,
      label: RESUMES[0].label,
      path: RESUMES[0].path,
      matchCount: 0
    };
  }

  return bestMatch;
}

module.exports = {
  recommendResume
};
