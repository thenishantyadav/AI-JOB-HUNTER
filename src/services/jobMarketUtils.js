const KNOWN_SKILLS = [
  "Node.js",
  "Backend",
  "JavaScript",
  "React",
  "Python",
  "Kafka",
  "SQL",
  "Elasticsearch",
  "Docker",
  "Kubernetes"
];

const SALARY_MULTIPLIERS = {
  k: 1000,
  l: 100000,
  lakh: 100000,
  lakhs: 100000,
  lac: 100000,
  m: 1000000
};

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function slugify(value) {
  return normalizeText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildJobHash(job) {
  return [job.title, job.company, job.location]
    .map((value) => slugify(value))
    .join("|");
}

function extractSkills(text) {
  const haystack = normalizeText(text).toLowerCase();

  return KNOWN_SKILLS.filter((skill) => {
    const pattern = skill.toLowerCase().replace(".", "\\.");
    return new RegExp(`\\b${pattern}\\b`, "i").test(haystack);
  });
}

function parsePostedAt(value, now = new Date()) {
  const normalized = normalizeText(value).toLowerCase();

  if (!normalized || normalized === "unknown") {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}/.test(normalized)) {
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (normalized === "today" || normalized === "just posted" || normalized === "just now") {
    return now;
  }

  if (normalized === "yesterday") {
    return new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  const hourMatch = normalized.match(/(\d+)\s*(hour|hr)/);
  if (hourMatch) {
    return new Date(now.getTime() - Number(hourMatch[1]) * 60 * 60 * 1000);
  }

  const minuteMatch = normalized.match(/(\d+)\s*(minute|min)/);
  if (minuteMatch) {
    return new Date(now.getTime() - Number(minuteMatch[1]) * 60 * 1000);
  }

  const dayMatch = normalized.match(/(\d+)\s*day/);
  if (dayMatch) {
    return new Date(now.getTime() - Number(dayMatch[1]) * 24 * 60 * 60 * 1000);
  }

  const weekMatch = normalized.match(/(\d+)\s*week/);
  if (weekMatch) {
    return new Date(now.getTime() - Number(weekMatch[1]) * 7 * 24 * 60 * 60 * 1000);
  }

  const monthMatch = normalized.match(/(\d+)\s*month/);
  if (monthMatch) {
    const parsed = new Date(now);
    parsed.setMonth(parsed.getMonth() - Number(monthMatch[1]));
    return parsed;
  }

  return null;
}

function timeAgo(date, now = new Date()) {
  if (!date) {
    return "Unknown";
  }

  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return "Unknown";
  }

  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const minutes = Math.floor(diffMs / (60 * 1000));
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  if (minutes < 60) {
    return `${Math.max(minutes, 1)} minute${minutes === 1 ? "" : "s"} ago`;
  }

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function parseSalaryValue(fragment) {
  const normalized = normalizeText(fragment).toLowerCase().replace(/,/g, "");
  const match = normalized.match(/(\d+(?:\.\d+)?)\s*(k|l|m|lac|lakh|lakhs)?/i);

  if (!match) {
    return null;
  }

  const base = Number(match[1]);
  const multiplier = match[2] ? SALARY_MULTIPLIERS[match[2].toLowerCase()] || 1 : 1;
  return base * multiplier;
}

function estimateAnnualSalary(salaryText) {
  const normalized = normalizeText(salaryText);

  if (!normalized || /not disclosed/i.test(normalized)) {
    return null;
  }

  const matches = normalized.match(/\d+(?:\.\d+)?\s*(?:k|l|m|lac|lakh|lakhs)?/gi);
  if (!matches || matches.length === 0) {
    return null;
  }

  const values = matches.map(parseSalaryValue).filter((value) => value && Number.isFinite(value));
  if (values.length === 0) {
    return null;
  }

  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.round(average);
}

function formatCompactCurrency(value) {
  if (!value || !Number.isFinite(value)) {
    return "Not disclosed";
  }

  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(1)}Cr`;
  }

  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`;
  }

  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(0)}k`;
  }

  return `₹${value}`;
}

module.exports = {
  KNOWN_SKILLS,
  buildJobHash,
  estimateAnnualSalary,
  extractSkills,
  formatCompactCurrency,
  parsePostedAt,
  timeAgo
};
