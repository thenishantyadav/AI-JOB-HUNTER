# Job Hunter Automation Tool

Job Hunter Automation Tool is a Node.js automation system that scans public software engineering job listings, filters them against your target skills, stores new matches in MongoDB, and sends Telegram alerts for newly discovered roles.

## Features

- Public job scraping for LinkedIn Jobs, Naukri, Indeed, Wellfound, and Instahyre
- Skill-based filtering using your configured software engineering keywords
- Duplicate prevention with MongoDB unique indexes
- Telegram notifications for new matching jobs
- Hourly email digest with up to 2 new jobs
- Automatic scheduling every 10 minutes with `node-cron`
- Express dashboard for monitoring totals, daily discoveries, and recent jobs
- Docker and Docker Compose support
- Heuristic job scoring to prioritize stronger matches
- Resume recommendation for backend and DevOps roles

## Project Structure

```text
job-hunter-bot/
  src/
    config/
      env.js
      jobSearchConfig.js
    database/
      models/
        Job.js
      mongo.js
    notifications/
      telegramNotifier.js
    routes/
      dashboardRoutes.js
    scheduler/
      jobScheduler.js
    scrapers/
      indeedScraper.js
      instahyreScraper.js
      linkedinScraper.js
      naukriScraper.js
      utils.js
      wellfoundScraper.js
    services/
      jobMatcher.js
      jobPipelineService.js
      jobRepository.js
      jobScoringService.js
      scrapeRuntime.js
    app.js
    server.js
  .env.example
  .gitignore
  Dockerfile
  docker-compose.yml
  package.json
  README.md
```

## Tech Stack

- Node.js
- Express.js
- Playwright
- Axios + Cheerio
- node-cron
- Telegram Bot API
- MongoDB + Mongoose
- Docker

## Environment Variables

Create a `.env` file in the project root:

```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/job-hunter-bot
TELEGRAM_TOKEN=
TELEGRAM_CHAT_ID=
CRON_EXPRESSION=*/10 * * * *
EMAIL_DIGEST_CRON=0 * * * *
HEADLESS=true
SCRAPE_ON_START=true
JOB_SEARCH_LOCATION=India
JOB_SEARCH_COUNTRY=in
EMAIL_ENABLED=false
EMAIL_FROM=
EMAIL_TO=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
```

## Installation

1. Install Node.js 20+ and MongoDB 7+.
2. Copy `.env.example` to `.env` and fill in your Telegram and MongoDB values.
3. Install dependencies:

```bash
npm install
```

4. Install Playwright browsers:

```bash
npx playwright install chromium
```

5. Start the app:

```bash
npm run dev
```

## How It Works

1. The scheduler triggers every 10 minutes.
2. Each scraper loads public job search pages for a set of software engineering keywords.
3. Extracted jobs are filtered by title using the configured skills:
   - Node.js
   - Backend
   - Software Engineer
   - Java
   - Python
   - Kafka
   - Elasticsearch
   - SQL
   - React
4. New jobs are inserted into MongoDB.
5. Only unseen jobs trigger Telegram notifications.
6. The system recommends a resume for each matching job.
7. Every hour, the system can send an email digest with up to 2 unseen jobs.
8. The dashboard shows totals and recent jobs.

## Telegram Notification Format

```text
🚀 New Job Found

Title: <job title>
Company: <company>
Location: <location>
Recommended Resume: <resume label> (<resume path>)
Apply Here: <job link>
```

## Email Digest

If email is enabled, the app sends one digest every hour with up to 2 new jobs that have not yet been emailed.

For Gmail, use:

- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=587`
- `SMTP_SECURE=false`
- `SMTP_USER=your_gmail@gmail.com`
- `SMTP_PASS=your_gmail_app_password`

You must use a Gmail App Password, not your normal Gmail login password.

## Resume Mapping

- Backend Resume: `C:\Users\ny926\Downloads\NISHANT_YADAV_BACKEND (1).pdf`
- DevOps Resume: `C:\Users\ny926\Downloads\DEVOPS_RESUME.pdf`

The app recommends the backend resume for software engineering, backend, Node.js, Java, Python, SQL, Kafka, Elasticsearch, and React-oriented roles. It recommends the DevOps resume for DevOps, SRE, cloud, infrastructure, Docker, Kubernetes, Terraform, and CI/CD roles.

## Running with Docker

Use Docker Compose to start the app and MongoDB together:

```bash
docker compose up --build
```

The dashboard will be available at `http://localhost:3000`.

## Keep It Running After Closing VS Code

Use PM2 if you want the app to keep running in the background on your machine.

1. Install dependencies:

```bash
npm install
```

2. Start the app with PM2:

```bash
npm run pm2:start
```

3. Check logs:

```bash
npm run pm2:logs
```

4. Restart after changes:

```bash
npm run pm2:restart
```

5. Stop the app:

```bash
npm run pm2:stop
```

If you close VS Code, the PM2-managed process will continue running.

If PM2 cannot write to your Windows user profile, this project is configured to keep PM2 data in the local project folder under `.pm2`.

## Deployment

### Option 1: VPS or VM

1. Install Docker and Docker Compose.
2. Clone the repository.
3. Create the `.env` file.
4. Run:

```bash
docker compose up -d --build
```

5. Add a reverse proxy like Nginx if you want a public dashboard.

### Option 2: Railway / Render / Fly.io

1. Provision a MongoDB database or use MongoDB Atlas.
2. Add environment variables from `.env.example`.
3. Deploy the container using the included `Dockerfile`.
4. Ensure the runtime can access Telegram and the public job sites.

## API Endpoints

- `GET /health` - health check
- `GET /` - dashboard
- `GET /api/stats` - JSON dashboard stats
- `POST /run` - trigger a manual scrape

## Notes and Production Considerations

- Scraping selectors on public job boards can change. Each site is isolated in its own scraper module so updates stay local.
- Some sites are JavaScript-heavy and may throttle bot-like traffic. Playwright is included to render public pages where static HTML is insufficient.
- This project only targets public listings without login.
- Respect each site’s terms, rate limits, and robots guidance before production deployment.
- Resume auto-submit and browser extensions are intentionally excluded from the default implementation because they introduce higher operational and compliance risk.

## Future Improvements

- Gmail or Slack alert channels
- More advanced ranking with LLM-based job scoring
- User-specific saved searches
- Application tracking workflow with notes and reminders
