const axios = require("axios");
const { chromium } = require("playwright");
const cheerio = require("cheerio");

const { env } = require("../config/env");
const { SEARCH_TERMS } = require("../config/jobSearchConfig");

const DEFAULT_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9"
};

function buildSearchTerms(limit = SEARCH_TERMS.length) {
  return SEARCH_TERMS.slice(0, limit);
}

async function fetchHtml(url) {
  const response = await axios.get(url, {
    headers: DEFAULT_HEADERS,
    timeout: 30000
  });

  return response.data;
}

async function fetchHtmlWithBrowser(url, waitForTimeout = 2500) {
  const browser = await chromium.launch({ headless: env.headless });

  try {
    const page = await browser.newPage({
      userAgent: DEFAULT_HEADERS["User-Agent"]
    });

    await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45000
    });

    await page.waitForTimeout(waitForTimeout);
    return await page.content();
  } finally {
    await browser.close();
  }
}

function loadHtml(html) {
  return cheerio.load(html);
}

function absoluteUrl(baseUrl, link) {
  try {
    return new URL(link, baseUrl).toString();
  } catch (error) {
    return link;
  }
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function buildExternalId(source, link, fallbackText) {
  return `${source}:${link || fallbackText}`.toLowerCase();
}

module.exports = {
  absoluteUrl,
  buildExternalId,
  buildSearchTerms,
  cleanText,
  fetchHtml,
  fetchHtmlWithBrowser,
  loadHtml
};
