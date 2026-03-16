const dotenv = require("dotenv");

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 3000),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/job-hunter-bot",
  telegramToken: process.env.TELEGRAM_TOKEN || "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID || "",
  cronExpression: process.env.CRON_EXPRESSION || "*/10 * * * *",
  emailDigestCron: process.env.EMAIL_DIGEST_CRON || "0 * * * *",
  headless: String(process.env.HEADLESS || "true").toLowerCase() !== "false",
  scrapeOnStart: String(process.env.SCRAPE_ON_START || "true").toLowerCase() !== "false",
  searchLocation: process.env.JOB_SEARCH_LOCATION || "India",
  searchCountry: process.env.JOB_SEARCH_COUNTRY || "in",
  emailEnabled: String(process.env.EMAIL_ENABLED || "false").toLowerCase() === "true",
  emailFrom: process.env.EMAIL_FROM || "",
  emailTo: process.env.EMAIL_TO || "",
  smtpHost: process.env.SMTP_HOST || "smtp.gmail.com",
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || ""
};

module.exports = {
  env
};
