const express = require("express");

const { getDashboardStatsWithFilters, markJobApplied } = require("../services/jobRepository");
const { executeJobRun } = require("../scheduler/jobScheduler");
const { isScrapeRunning } = require("../services/scrapeRuntime");

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderHtml(stats) {
  const rows = stats.latestJobs
    .map((job) => {
      return `
        <tr>
          <td>${escapeHtml(job.source)}</td>
          <td>${escapeHtml(job.title)}</td>
          <td>${escapeHtml(job.company)}</td>
          <td>${escapeHtml(job.location)}</td>
          <td>${escapeHtml(job.experience || "Not specified")}</td>
          <td>${escapeHtml(job.salary || "Not disclosed")}</td>
          <td>${escapeHtml(job.score || 0)}<br /><small>${escapeHtml(job.matchIndicator || "Low match")}</small></td>
          <td>${escapeHtml(job.recommendedResume ? job.recommendedResume.label : "Not assigned")}</td>
          <td><a href="${escapeHtml(job.link)}" target="_blank" rel="noreferrer">Open</a></td>
        </tr>
      `;
    })
    .join("");

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Job Hunter Dashboard</title>
        <style>
          :root {
            color-scheme: light;
            --bg: #f4efe7;
            --panel: #fffaf3;
            --ink: #1f2933;
            --muted: #6b7280;
            --accent: #b45309;
            --line: #e5dccf;
          }
          body {
            margin: 0;
            font-family: Georgia, "Times New Roman", serif;
            background: radial-gradient(circle at top, #fff7ed, var(--bg) 48%);
            color: var(--ink);
          }
          main {
            max-width: 1100px;
            margin: 0 auto;
            padding: 32px 20px 64px;
          }
          h1 {
            margin-bottom: 8px;
          }
          p {
            color: var(--muted);
          }
          .cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 16px;
            margin: 24px 0 32px;
          }
          .card {
            padding: 20px;
            border: 1px solid var(--line);
            background: var(--panel);
            border-radius: 18px;
            box-shadow: 0 10px 30px rgba(31, 41, 51, 0.05);
          }
          .value {
            font-size: 2rem;
            font-weight: bold;
          }
          .label {
            color: var(--muted);
          }
          .actions {
            display: flex;
            gap: 12px;
            margin-bottom: 24px;
            flex-wrap: wrap;
          }
          .filters {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 12px;
            margin-bottom: 24px;
            padding: 16px;
            border: 1px solid var(--line);
            border-radius: 18px;
            background: var(--panel);
          }
          label {
            display: flex;
            flex-direction: column;
            gap: 6px;
            color: var(--muted);
            font-size: 0.95rem;
          }
          input {
            border: 1px solid var(--line);
            border-radius: 12px;
            padding: 10px 12px;
            background: white;
          }
          button {
            border: none;
            border-radius: 999px;
            padding: 12px 18px;
            background: var(--accent);
            color: white;
            cursor: pointer;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            background: var(--panel);
            border-radius: 18px;
            overflow: hidden;
          }
          th, td {
            padding: 14px;
            border-bottom: 1px solid var(--line);
            text-align: left;
            vertical-align: top;
          }
          th {
            background: #fef3c7;
          }
          a {
            color: var(--accent);
          }
        </style>
      </head>
      <body>
        <main>
          <h1>Job Hunter Dashboard</h1>
          <p>Automated public job discovery with MongoDB persistence and Telegram alerts.</p>
          <div class="actions">
            <form method="post" action="/run">
              <button type="submit">Run Scan Now</button>
            </form>
            <div>${isScrapeRunning() ? "A scrape run is currently active." : "Scheduler is idle."}</div>
          </div>
          <form class="filters" method="get" action="/">
            <label>
              Minimum score
              <input type="number" name="minScore" min="0" max="100" value="${escapeHtml(stats.filters.minScore)}" />
            </label>
            <label>
              Maximum experience
              <input type="number" name="maxExperience" min="0" max="20" value="${escapeHtml(stats.filters.maxExperience)}" />
            </label>
            <label>
              Location filter
              <input type="text" name="location" value="${escapeHtml(stats.filters.location)}" placeholder="Bangalore, Remote, Pune" />
            </label>
            <div style="display:flex;align-items:end;gap:12px;">
              <button type="submit">Apply Filters</button>
            </div>
          </form>
          <section class="cards">
            <div class="card">
              <div class="value">${stats.totalJobs}</div>
              <div class="label">Total jobs found</div>
            </div>
            <div class="card">
              <div class="value">${stats.newJobsToday}</div>
              <div class="label">New jobs today</div>
            </div>
            <div class="card">
              <div class="value">${stats.appliedJobs}</div>
              <div class="label">Applied jobs</div>
            </div>
          </section>
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Title</th>
                <th>Company</th>
                <th>Location</th>
                <th>Experience</th>
                <th>Salary</th>
                <th>Score</th>
                <th>Resume</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </main>
      </body>
    </html>
  `;
}

function createDashboardRouter() {
  const router = express.Router();

  router.get("/", async (req, res, next) => {
    try {
      const stats = await getDashboardStatsWithFilters(req.query);
      res.type("html").send(renderHtml(stats));
    } catch (error) {
      next(error);
    }
  });

  router.get("/api/stats", async (req, res, next) => {
    try {
      const stats = await getDashboardStatsWithFilters(req.query);
      res.json(stats);
    } catch (error) {
      next(error);
    }
  });

  router.post("/run", async (req, res, next) => {
    try {
      if (isScrapeRunning()) {
        if (req.headers.accept && req.headers.accept.includes("text/html")) {
          return res.redirect("/");
        }

        return res.status(409).json({ message: "A scrape is already in progress." });
      }

      const result = await executeJobRun("manual");

      if (req.headers.accept && req.headers.accept.includes("text/html")) {
        return res.redirect("/");
      }

      return res.json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/api/jobs/:id/applied", async (req, res, next) => {
    try {
      const job = await markJobApplied(req.params.id, true);

      if (!job) {
        return res.status(404).json({ message: "Job not found." });
      }

      return res.json(job);
    } catch (error) {
      return next(error);
    }
  });

  router.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({
      message: "Unexpected server error"
    });
  });

  return router;
}

module.exports = {
  createDashboardRouter
};
