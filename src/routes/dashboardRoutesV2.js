const express = require("express");

const {
  getDashboardStatsWithFilters,
  markJobApplied,
  updateJobStatus
} = require("../services/jobRepository");
const { executeJobRun } = require("../scheduler/jobScheduler");
const { runTestEmail } = require("../services/emailDigestService");
const { formatSalaryForDisplay } = require("../services/jobDataFormatterV2");
const { getScrapeRuntime, isScrapeRunning } = require("../services/scrapeRuntime");
const { timeAgo } = require("../services/jobMarketUtils");

const STATUS_OPTIONS = ["Saved", "Applied", "Interview", "Rejected", "Offer"];

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function prefersHtml(req) {
  return req.headers.accept && req.headers.accept.includes("text/html");
}

function renderBarRows(items, labelKey, valueKey) {
  if (!items || items.length === 0) {
    return '<div class="empty-panel">No data available yet.</div>';
  }

  const maxValue = Math.max(...items.map((item) => item[valueKey]), 1);

  return items
    .map((item) => {
      const width = Math.max(8, Math.round((item[valueKey] / maxValue) * 100));
      return `
        <div class="bar-row">
          <div class="bar-head">
            <span>${escapeHtml(item[labelKey])}</span>
            <strong>${escapeHtml(item[valueKey])}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
        </div>
      `;
    })
    .join("");
}

function renderSourceDistribution(items) {
  if (!items || items.length === 0) {
    return '<div class="empty-panel">No source data available yet.</div>';
  }

  const total = items.reduce((sum, item) => sum + item.count, 0) || 1;
  const gradients = [];
  let current = 0;
  const colors = ["#cb6b00", "#0f766e", "#2563eb", "#7c3aed", "#be123c"];

  items.forEach((item, index) => {
    const slice = (item.count / total) * 100;
    gradients.push(`${colors[index % colors.length]} ${current}% ${current + slice}%`);
    current += slice;
  });

  return `
    <div class="donut-wrap">
      <div class="donut-chart" style="background: conic-gradient(${gradients.join(", ")});"></div>
      <div class="donut-legend">
        ${items
          .map(
            (item, index) => `
              <div class="legend-row">
                <span><span class="legend-dot" style="background:${colors[index % colors.length]}"></span>${escapeHtml(item.source)}</span>
                <strong>${escapeHtml(item.count)}</strong>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderStatusCards(statusCounts) {
  return STATUS_OPTIONS.map((status) => {
    return `
      <article class="metric-card compact">
        <div class="metric-label">${escapeHtml(status)}</div>
        <div class="metric-value small">${escapeHtml(statusCounts[status] || 0)}</div>
      </article>
    `;
  }).join("");
}

function renderRows(jobs) {
  return jobs
    .map((job) => {
      const matchIndicator = job.matchIndicator || "Low Match";
      const indicatorClass = matchIndicator.toLowerCase().replace(/\s+/g, "-");

      return `
        <tr>
          <td><span class="source-pill">${escapeHtml(job.source)}</span></td>
          <td class="job-title-cell"><strong>${escapeHtml(job.title)}</strong></td>
          <td>${escapeHtml(job.company)}</td>
          <td>${escapeHtml(job.location)}</td>
          <td>${escapeHtml(timeAgo(job.postedAt))}</td>
          <td>${escapeHtml(job.experience || "Not specified")}</td>
          <td>${escapeHtml(formatSalaryForDisplay(job.salary))}</td>
          <td><div class="score-value">${escapeHtml(job.score || 0)}</div></td>
          <td><span class="match-pill ${escapeHtml(indicatorClass)}">${escapeHtml(matchIndicator)}</span></td>
          <td>
            <form method="post" action="/jobs/${escapeHtml(job._id)}/status" class="status-form">
              <select name="status">
                ${STATUS_OPTIONS.map((status) => {
                  const selected = job.status === status ? "selected" : "";
                  return `<option value="${escapeHtml(status)}" ${selected}>${escapeHtml(status)}</option>`;
                }).join("")}
              </select>
              <button class="inline-btn" type="submit">Update</button>
            </form>
          </td>
          <td>${escapeHtml(job.recommendedResume ? job.recommendedResume.label : "Not assigned")}</td>
          <td class="link-cell">
            <a class="table-link" href="${escapeHtml(job.link)}" target="_blank" rel="noreferrer">Open</a>
            ${
              job.status === "Saved"
                ? `<form method="post" action="/jobs/${escapeHtml(job._id)}/applied"><button class="apply-btn" type="submit">Mark as Applied</button></form>`
                : '<span class="applied-pill">Tracked</span>'
            }
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderHtml(stats) {
  const rows = renderRows(stats.latestJobs);
  const scrapeStatusText = isScrapeRunning() ? "Scrape currently running" : "Scheduler idle and healthy";

  return `
    <!DOCTYPE html>
    <html lang="en" data-theme="light">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Job Market Intelligence System</title>
        <style>
          :root { --bg:#f4efe6; --bg-accent:radial-gradient(circle at top left, rgba(210,125,0,0.16), transparent 34%), radial-gradient(circle at top right, rgba(16,163,127,0.14), transparent 28%), linear-gradient(180deg, #f8f2e9 0%, #efe7dc 100%); --panel:rgba(255,251,245,0.84); --panel-strong:rgba(255,248,238,0.96); --ink:#17212b; --muted:#5f6b76; --line:rgba(104,80,48,0.14); --accent:#cb6b00; --accent-strong:#9e5000; --accent-soft:rgba(203,107,0,0.12); --success:#15803d; --warning:#ca8a04; --danger:#b91c1c; --shadow:0 24px 64px rgba(23,33,43,0.1); --font-ui:"Segoe UI","Inter",sans-serif; --font-display:"Georgia","Times New Roman",serif; }
          html[data-theme="dark"] { --bg:#0b1220; --bg-accent:radial-gradient(circle at top left, rgba(251,146,60,0.2), transparent 32%), radial-gradient(circle at top right, rgba(56,189,248,0.16), transparent 28%), linear-gradient(180deg, #0b1220 0%, #111827 100%); --panel:rgba(13,19,33,0.84); --panel-strong:rgba(17,24,39,0.96); --ink:#e5edf7; --muted:#9aa7b5; --line:rgba(148,163,184,0.18); --accent:#fb923c; --accent-strong:#f97316; --accent-soft:rgba(251,146,60,0.18); --success:#4ade80; --warning:#facc15; --danger:#f87171; --shadow:0 24px 64px rgba(0,0,0,0.34); }
          * { box-sizing:border-box; } body { margin:0; font-family:var(--font-ui); background:var(--bg-accent); color:var(--ink); } .shell { max-width:1480px; margin:0 auto; padding:36px 20px 72px; }
          .hero,.panel,.metric-card,.table-wrap { border:1px solid var(--line); border-radius:24px; background:var(--panel); backdrop-filter:blur(18px); box-shadow:var(--shadow); }
          .hero { padding:32px; position:relative; overflow:hidden; } .hero::after { content:""; position:absolute; inset:auto -10% -50% auto; width:340px; height:340px; background:radial-gradient(circle, var(--accent-soft), transparent 66%); pointer-events:none; }
          .hero-top,.metric-strip,.status-row,.grid-2,.grid-3,.filters { display:grid; gap:18px; } .hero-top { grid-template-columns:minmax(0,1fr) auto; align-items:start; }
          .eyebrow { display:inline-flex; padding:8px 12px; border-radius:999px; background:var(--accent-soft); color:var(--accent); font-size:0.82rem; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; }
          h1 { margin:14px 0 10px; font-family:var(--font-display); font-size:clamp(2.2rem,4vw,4rem); line-height:0.94; } .subtitle,.panel-note,.subtle { color:var(--muted); line-height:1.6; }
          .theme-toggle,.primary-btn,.secondary-btn,.inline-btn,.apply-btn,select,input { border-radius:14px; padding:10px 14px; font:inherit; }
          .theme-toggle,.secondary-btn,.inline-btn,.apply-btn,select,input { border:1px solid var(--line); background:var(--panel-strong); color:var(--ink); }
          .primary-btn { border:1px solid transparent; background:linear-gradient(135deg,var(--accent),var(--accent-strong)); color:white; }
          .metric-strip { grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); margin-top:24px; } .status-row { grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); margin-top:20px; } .metric-card,.panel { padding:20px; }
          .metric-label { color:var(--muted); font-size:0.88rem; margin-bottom:10px; text-transform:uppercase; letter-spacing:0.05em; } .metric-value { font-family:var(--font-display); font-size:2.4rem; line-height:1; } .metric-value.small { font-size:2rem; }
          .grid-2 { grid-template-columns:minmax(0,1.2fr) minmax(320px,0.8fr); margin-top:24px; } .grid-3 { grid-template-columns:repeat(3,minmax(0,1fr)); margin-top:24px; } .control-stack,.insight-list,.status-form,.link-cell form { display:grid; gap:10px; } .filters { grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); }
          label { display:grid; gap:7px; color:var(--muted); font-size:0.9rem; } .status-chip { display:inline-flex; align-items:center; gap:10px; padding:10px 14px; border-radius:999px; background:var(--panel-strong); color:var(--muted); border:1px solid var(--line); } .status-chip::before { content:""; width:10px; height:10px; border-radius:50%; background:${isScrapeRunning() ? "var(--warning)" : "var(--success)"}; }
          .bar-row { margin-bottom:14px; } .bar-head,.legend-row,.insight-row { display:flex; justify-content:space-between; gap:12px; align-items:center; } .bar-track { margin-top:8px; height:10px; border-radius:999px; background:color-mix(in srgb, var(--accent-soft) 40%, transparent); overflow:hidden; } .bar-fill { height:100%; border-radius:inherit; background:linear-gradient(90deg,var(--accent),var(--accent-strong)); }
          .donut-wrap { display:grid; grid-template-columns:180px minmax(0,1fr); gap:20px; align-items:center; } .donut-chart { width:180px; height:180px; border-radius:50%; position:relative; } .donut-chart::after { content:""; position:absolute; inset:32px; border-radius:50%; background:var(--panel); } .legend-row,.insight-row { padding:10px 0; border-bottom:1px solid var(--line); } .legend-dot { width:12px; height:12px; border-radius:50%; display:inline-block; margin-right:8px; }
          .table-wrap { overflow:auto; margin-top:24px; } table { width:100%; min-width:1380px; border-collapse:collapse; } thead th { position:sticky; top:0; z-index:1; padding:16px; text-align:left; font-size:0.78rem; letter-spacing:0.05em; text-transform:uppercase; color:var(--muted); background:var(--panel-strong); border-bottom:1px solid var(--line); } tbody td { padding:16px; border-bottom:1px solid var(--line); vertical-align:top; }
          .source-pill,.match-pill,.applied-pill { display:inline-flex; border-radius:999px; padding:7px 10px; font-size:0.76rem; font-weight:700; letter-spacing:0.05em; text-transform:uppercase; } .source-pill { background:var(--accent-soft); color:var(--accent); } .match-pill { border:1px solid var(--line); } .match-pill.low-match { color:var(--danger); background:color-mix(in srgb, var(--danger) 12%, transparent); } .match-pill.medium-match { color:#a16207; background:color-mix(in srgb, var(--warning) 14%, transparent); } .match-pill.high-match { color:var(--success); background:color-mix(in srgb, var(--success) 14%, transparent); }
          .score-value { font-weight:700; font-size:1.12rem; } .applied-pill { margin-top:8px; background:color-mix(in srgb, var(--success) 14%, transparent); color:var(--success); } .table-link { color:var(--accent); font-weight:700; text-decoration:none; } .empty-panel,.empty-state { color:var(--muted); text-align:center; padding:24px 0; } .error-list { margin:0; padding-left:18px; color:var(--muted); }
          @media (max-width:1100px) { .grid-2,.grid-3,.hero-top,.donut-wrap { grid-template-columns:1fr; } }
        </style>
      </head>
      <body>
        <div class="shell">
          <section class="hero">
            <div class="hero-top">
              <div>
                <span class="eyebrow">Market Intelligence</span>
                <h1>Job Market Intelligence System</h1>
                <p class="subtitle">Track hiring momentum, market demand, compensation signals, and scraper health from one backend-driven control surface.</p>
              </div>
              <div><button type="button" class="theme-toggle" id="themeToggle">Dark Mode</button></div>
            </div>
            <div class="metric-strip">
              <article class="metric-card"><div class="metric-label">Total Jobs</div><div class="metric-value">${stats.totalJobs}</div></article>
              <article class="metric-card"><div class="metric-label">New Jobs Today</div><div class="metric-value">${stats.newJobsToday}</div></article>
              <article class="metric-card"><div class="metric-label">Applied Jobs</div><div class="metric-value">${stats.appliedJobs}</div></article>
              <article class="metric-card"><div class="metric-label">Average Salary</div><div class="metric-value small">${escapeHtml(stats.analytics.salary.average)}</div></article>
              <article class="metric-card"><div class="metric-label">Highest Salary</div><div class="metric-value small">${escapeHtml(stats.analytics.salary.highest)}</div></article>
              <article class="metric-card"><div class="metric-label">Median Salary</div><div class="metric-value small">${escapeHtml(stats.analytics.salary.median)}</div></article>
            </div>
            <div class="status-row">${renderStatusCards(stats.statusCounts)}</div>
          </section>
          <section class="grid-2">
            <aside class="panel">
              <h2>Operations</h2>
              <p class="panel-note">Control scans, test delivery channels, and monitor runtime state without leaving the dashboard.</p>
              <div class="control-stack">
                <form method="post" action="/run"><button class="primary-btn" type="submit">Run Scan Now</button></form>
                <form method="post" action="/test-email"><button class="secondary-btn" type="submit">Send Test Email</button></form>
                <div class="status-chip">${escapeHtml(scrapeStatusText)}</div>
              </div>
            </aside>
            <section class="panel">
              <h2>Filters</h2>
              <p class="panel-note">Filter the live job table by score, experience ceiling, and location while preserving the market analytics above.</p>
              <form class="filters" method="get" action="/">
                <label>Minimum score<input type="number" name="minScore" min="0" max="100" value="${escapeHtml(stats.filters.minScore)}" /></label>
                <label>Maximum experience<input type="number" name="maxExperience" min="0" max="20" value="${escapeHtml(stats.filters.maxExperience)}" /></label>
                <label>Location filter<input type="text" name="location" value="${escapeHtml(stats.filters.location)}" placeholder="Remote, Bangalore, Pune" /></label>
                <div><button class="primary-btn" type="submit">Apply Filters</button></div>
              </form>
            </section>
          </section>
          <section class="grid-3">
            <article class="panel"><h3>Skill Demand Analytics</h3><p class="subtle">Top 10 demanded skills across scraped descriptions.</p>${renderBarRows(stats.analytics.topSkills, "skill", "count")}</article>
            <article class="panel"><h3>Top Hiring Companies</h3><p class="subtle">Companies with the highest number of matching openings.</p>${renderBarRows(stats.analytics.topCompanies, "company", "count")}</article>
            <article class="panel"><h3>Job Source Distribution</h3><p class="subtle">Distribution across major job sources.</p>${renderSourceDistribution(stats.analytics.sourceDistribution)}</article>
          </section>
          <section class="grid-2">
            <article class="panel">
              <h2>Job Market Insights</h2>
              <p class="panel-note">Condensed signals from the current market snapshot.</p>
              <div class="insight-list">
                <div class="insight-row"><span>Average experience required</span><strong>${escapeHtml(stats.analytics.averageExperienceRequired)} years</strong></div>
                <div class="insight-row"><span>Top hiring location</span><strong>${escapeHtml(stats.analytics.topLocations[0] ? stats.analytics.topLocations[0].location : "Unknown")}</strong></div>
                <div class="insight-row"><span>Top demanded skill</span><strong>${escapeHtml(stats.analytics.topSkills[0] ? stats.analytics.topSkills[0].skill : "Unknown")}</strong></div>
              </div>
              <h3 style="margin-top:20px;">Top Hiring Locations</h3>
              ${renderBarRows(stats.analytics.topLocations, "location", "count")}
            </article>
            <article class="panel">
              <h2>Scheduler Monitoring</h2>
              <p class="panel-note">Runtime visibility for the scrape scheduler and source health.</p>
              <div class="insight-list">
                <div class="insight-row"><span>Last scrape time</span><strong>${escapeHtml(stats.systemHealth.lastScrapeTime ? new Date(stats.systemHealth.lastScrapeTime).toLocaleString() : "Never")}</strong></div>
                <div class="insight-row"><span>Jobs scraped</span><strong>${escapeHtml(stats.systemHealth.jobsScraped)}</strong></div>
                <div class="insight-row"><span>Sources active</span><strong>${escapeHtml(stats.systemHealth.sourcesActive)}</strong></div>
                <div class="insight-row"><span>Error count</span><strong>${escapeHtml(stats.systemHealth.errors.length)}</strong></div>
              </div>
              <h3 style="margin-top:20px;">Latest errors</h3>
              ${stats.systemHealth.errors.length > 0 ? `<ul class="error-list">${stats.systemHealth.errors.map((error) => `<li>${escapeHtml(error.source)}: ${escapeHtml(error.message)}</li>`).join("")}</ul>` : '<div class="empty-panel">No scheduler errors recorded in the latest run.</div>'}
            </article>
          </section>
          <section class="table-wrap">
            <table>
              <thead>
                <tr><th>Source</th><th>Title</th><th>Company</th><th>Location</th><th>Posted</th><th>Experience</th><th>Salary</th><th>Score</th><th>Match</th><th>Status</th><th>Resume</th><th>Link</th></tr>
              </thead>
              <tbody>${rows || `<tr><td class="empty-state" colspan="12">No jobs match the current filters.</td></tr>`}</tbody>
            </table>
          </section>
        </div>
        <script>
          (function () {
            var storageKey = "job-hunter-theme";
            var root = document.documentElement;
            var button = document.getElementById("themeToggle");
            function applyTheme(theme) {
              root.setAttribute("data-theme", theme);
              button.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
            }
            var savedTheme = localStorage.getItem(storageKey) || "light";
            applyTheme(savedTheme);
            button.addEventListener("click", function () {
              var nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
              localStorage.setItem(storageKey, nextTheme);
              applyTheme(nextTheme);
            });
          })();
        </script>
      </body>
    </html>
  `;
}

async function loadDashboardStats(query) {
  return getDashboardStatsWithFilters(query, getScrapeRuntime());
}

function createDashboardRouter() {
  const router = express.Router();

  router.get("/", async (req, res, next) => {
    try {
      const stats = await loadDashboardStats(req.query);
      res.type("html").send(renderHtml(stats));
    } catch (error) {
      next(error);
    }
  });

  router.get("/api/stats", async (req, res, next) => {
    try {
      const stats = await loadDashboardStats(req.query);
      res.json(stats);
    } catch (error) {
      next(error);
    }
  });

  router.get("/api/analytics", async (req, res, next) => {
    try {
      const stats = await loadDashboardStats(req.query);
      res.json(stats.analytics);
    } catch (error) {
      next(error);
    }
  });

  router.get("/api/health", async (req, res, next) => {
    try {
      const stats = await loadDashboardStats(req.query);
      res.json(stats.systemHealth);
    } catch (error) {
      next(error);
    }
  });

  router.post("/run", async (req, res, next) => {
    try {
      if (isScrapeRunning()) {
        if (prefersHtml(req)) {
          return res.redirect("/");
        }

        return res.status(409).json({ message: "A scrape is already in progress." });
      }

      const result = await executeJobRun("manual");

      if (prefersHtml(req)) {
        return res.redirect("/");
      }

      return res.json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/test-email", async (req, res, next) => {
    try {
      const result = await runTestEmail();

      if (prefersHtml(req)) {
        return res.redirect("/");
      }

      return res.json(result);
    } catch (error) {
      return next(error);
    }
  });

  router.post("/jobs/:id/applied", async (req, res, next) => {
    try {
      const job = await markJobApplied(req.params.id, true);

      if (!job) {
        return res.status(404).send("Job not found.");
      }

      return res.redirect("/");
    } catch (error) {
      return next(error);
    }
  });

  router.post("/jobs/:id/status", async (req, res, next) => {
    try {
      const job = await updateJobStatus(req.params.id, req.body.status);

      if (!job) {
        return res.status(404).send("Job not found.");
      }

      return res.redirect("/");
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

  router.post("/api/jobs/:id/status", async (req, res, next) => {
    try {
      const job = await updateJobStatus(req.params.id, req.body.status);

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
