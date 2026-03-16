# Deployment Guide

## Goal

Deploy the app publicly with:

- MongoDB Atlas for database
- GitHub for source control
- Render for hosting

## 1. Push to GitHub

If your repo has no remote yet:

```powershell
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

## 2. Create MongoDB Atlas

1. Sign in to MongoDB Atlas.
2. Create a new project.
3. Create an `M0` free cluster.
4. Create a database user.
5. Add a network access rule.

Recommended:
- For quick setup, temporarily allow `0.0.0.0/0`
- For tighter security later, restrict to Render outbound IP strategy you control

6. Click `Connect`.
7. Choose `Drivers`.
8. Copy the Node.js connection string.
9. Replace:
   - `<username>`
   - `<password>`
   - add `/job-hunter-bot` as the database name if not present

Example:

```text
mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/job-hunter-bot?retryWrites=true&w=majority
```

## 3. Create Render Web Service

1. Sign in to Render.
2. Click `New` -> `Web Service`.
3. Connect your GitHub repo.
4. Render will detect [render.yaml](/c:/Users/ny926/OneDrive/Desktop/AI%20JOB%20HUNTER/render.yaml).
5. Create the service.

## 4. Set Render Environment Variables

Set these in Render:

- `MONGO_URI`
- `TELEGRAM_TOKEN`
- `TELEGRAM_CHAT_ID`
- `JOB_SEARCH_LOCATION`
- `EMAIL_ENABLED`
- `EMAIL_FROM`
- `EMAIL_TO`
- `SMTP_USER`
- `SMTP_PASS`

Defaults already supplied in `render.yaml`:

- `PORT=10000`
- `CRON_EXPRESSION=*/15 * * * *`
- `EMAIL_DIGEST_CRON=0 * * * *`
- `HEADLESS=true`
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=587`
- `SMTP_SECURE=false`

## 5. Verify

After deploy, open:

```text
https://<your-render-service>.onrender.com/health
```

Expected response:

```json
{"ok":true,"service":"job-hunter-bot","timestamp":"..."}
```

Then open:

```text
https://<your-render-service>.onrender.com/
```

## 6. Notes

- Render requires the app to listen on the provided `PORT`; this project already does that.
- Public job scraping can be rate-limited or blocked, especially from cloud IP ranges.
- Some scrapers may need selector maintenance over time.
- Email and Telegram secrets should only be set in Render, not committed to git.
