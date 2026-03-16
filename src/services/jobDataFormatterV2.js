const NON_SALARY_VALUES = new Set([
  "full-time",
  "part-time",
  "contract",
  "permanent",
  "temporary",
  "internship",
  "freelance",
  "remote",
  "hybrid",
  "on-site"
]);

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function sanitizeSalary(value) {
  const salary = normalizeText(value);

  if (!salary) {
    return "Not disclosed";
  }

  const lowerSalary = salary.toLowerCase();
  const looksLikeSalary =
    /(?:\u20B9|\$|\u20AC|\u00A3|lpa|lac|lakhs?|k\b|\/year|per year|a year|annual|month|pm)/i.test(salary) ||
    /\d/.test(salary);

  if (NON_SALARY_VALUES.has(lowerSalary) || !looksLikeSalary) {
    return "Not disclosed";
  }

  return salary;
}

function formatSalaryForDisplay(value) {
  return sanitizeSalary(value);
}

module.exports = {
  formatSalaryForDisplay,
  sanitizeSalary
};
