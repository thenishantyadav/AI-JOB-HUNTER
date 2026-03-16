const { sanitizeSalary } = require("./jobDataFormatterV2");

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function parseExperience(text) {
  const normalized = normalizeText(text);

  if (!normalized) {
    return "Not specified";
  }

  const rangeMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:\+?\s*)?(?:-|to|\u2013|\u2014)\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  if (rangeMatch) {
    return `${rangeMatch[1]}-${rangeMatch[2]} years`;
  }

  const plusMatch = normalized.match(/(\d+(?:\.\d+)?)\s*\+\s*(?:years?|yrs?)/i);
  if (plusMatch) {
    return `${plusMatch[1]}+ years`;
  }

  const singleMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  if (singleMatch) {
    return `${singleMatch[1]} years`;
  }

  return "Not specified";
}

function parseExperienceYears(text) {
  const experience = parseExperience(text);

  if (experience === "Not specified") {
    return null;
  }

  const rangeMatch = experience.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
  if (rangeMatch) {
    return Number(rangeMatch[2]);
  }

  const plusMatch = experience.match(/(\d+(?:\.\d+)?)\+/);
  if (plusMatch) {
    return Number(plusMatch[1]);
  }

  const singleMatch = experience.match(/(\d+(?:\.\d+)?)/);
  return singleMatch ? Number(singleMatch[1]) : null;
}

function extractSalary(text) {
  const normalized = normalizeText(text);

  if (!normalized) {
    return "Not disclosed";
  }

  if (/not disclosed/i.test(normalized)) {
    return "Not disclosed";
  }

  const patterns = [
    /(?:\u20B9|Rs\.?\s?|INR\s?)\d+(?:\.\d+)?\s*(?:LPA|L|lac|lakh|lakhs|k)?\s*(?:-|to|\u2013|\u2014)\s*(?:\u20B9|Rs\.?\s?|INR\s?)?\d+(?:\.\d+)?\s*(?:LPA|L|lac|lakh|lakhs|k)?/i,
    /(?:\u20B9|Rs\.?\s?|INR\s?)\d+(?:\.\d+)?\s*(?:LPA|L|lac|lakh|lakhs|k)/i,
    /\$\s?\d+(?:\.\d+)?\s*[kKmM]?(?:\s*(?:-|to|\u2013|\u2014)\s*\$?\s?\d+(?:\.\d+)?\s*[kKmM]?)?/,
    /\d+(?:\.\d+)?\s*(?:LPA|lpa)/i
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) {
      return sanitizeSalary(match[0]);
    }
  }

  return "Not disclosed";
}

module.exports = {
  extractSalary,
  normalizeText,
  parseExperience,
  parseExperienceYears
};
