const axios = require("axios");

const { env } = require("../config/env");

function buildMessage(job) {
  const resumeLine = job.recommendedResume
    ? `Recommended Resume: ${job.recommendedResume.label} (${job.recommendedResume.path})`
    : "Recommended Resume: Not assigned";

  return [
    "🚀 New Job Found",
    "",
    `Title: ${job.title}`,
    `Company: ${job.company}`,
    `Location: ${job.location}`,
    `Experience: ${job.experience || "Not specified"}`,
    `Salary: ${job.salary || "Not disclosed"}`,
    `Score: ${job.score || 0} (${job.matchIndicator || "Low Match"})`,
    resumeLine,
    `Apply Here: ${job.link}`
  ].join("\n");
}

async function sendTelegramAlert(job) {
  if (!env.telegramToken || !env.telegramChatId) {
    console.warn("Telegram credentials are not configured. Skipping notification.");
    return;
  }

  const endpoint = `https://api.telegram.org/bot${env.telegramToken}/sendMessage`;

  await axios.post(endpoint, {
    chat_id: env.telegramChatId,
    text: buildMessage(job),
    disable_web_page_preview: false
  });
}

async function sendBulkTelegramAlerts(jobs) {
  const limitedJobs = jobs
    .filter((job) => Number(job.score || 0) >= 40)
    .slice(0, 5);

  for (const job of limitedJobs) {
    await sendTelegramAlert(job);
  }
}

module.exports = {
  sendBulkTelegramAlerts
};
