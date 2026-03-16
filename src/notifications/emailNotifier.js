const nodemailer = require("nodemailer");

const { env } = require("../config/env");

function buildDigestHtml(jobs) {
  const items = jobs
    .map((job) => {
      const resume = job.recommendedResume
        ? `${job.recommendedResume.label} - ${job.recommendedResume.path}`
        : "Not assigned";

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${job.title}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${job.company}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${job.location}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;">${resume}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;"><a href="${job.link}">Apply</a></td>
        </tr>
      `;
    })
    .join("");

  return `
    <div style="font-family:Arial,sans-serif;color:#111827;">
      <h2>Job Hunter Hourly Digest</h2>
      <p>Here are up to 2 new matching jobs from the last cycle.</p>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="text-align:left;padding:12px;border-bottom:2px solid #d1d5db;">Title</th>
            <th style="text-align:left;padding:12px;border-bottom:2px solid #d1d5db;">Company</th>
            <th style="text-align:left;padding:12px;border-bottom:2px solid #d1d5db;">Location</th>
            <th style="text-align:left;padding:12px;border-bottom:2px solid #d1d5db;">Resume</th>
            <th style="text-align:left;padding:12px;border-bottom:2px solid #d1d5db;">Link</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>
    </div>
  `;
}

function createTransporter() {
  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass
    }
  });
}

async function sendEmailDigest(jobs) {
  if (!env.emailEnabled) {
    return false;
  }

  if (!env.emailFrom || !env.emailTo || !env.smtpUser || !env.smtpPass) {
    console.warn("Email is enabled but SMTP configuration is incomplete. Skipping email digest.");
    return false;
  }

  const transporter = createTransporter();

  await transporter.sendMail({
    from: env.emailFrom,
    to: env.emailTo,
    subject: `Job Hunter Digest - ${jobs.length} new jobs`,
    html: buildDigestHtml(jobs)
  });

  return true;
}

module.exports = {
  sendEmailDigest
};
