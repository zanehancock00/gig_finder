import axios from "axios";
import * as cheerio from "cheerio";
import {
  ScrapedGig,
  JobType,
  ProjectType,
  Compensation,
  UnionStatus,
} from "@/types/gig";

const BASE_URL = "https://www.austinfilmmeet.com";
const ART_DEPT_URL = `${BASE_URL}/category/film-jobs/texas-video-film-crew-calls/videofilm-art-department-jobs/`;
const ALL_JOBS_URL = `${BASE_URL}/category/film-jobs/`;

function parseCompensation(text: string): Compensation {
  const lower = text.toLowerCase();
  if (lower.includes("paid gig") || lower.includes("paid position")) {
    return "paid";
  }
  if (lower.includes("unpaid") || lower.includes("volunteer") || lower.includes("deferred")) {
    return "unpaid";
  }
  if (lower.includes("stipend")) {
    return "stipend";
  }
  // Default to paid if mentions money or rate
  if (lower.includes("$") || lower.includes("rate") || lower.includes("compensation")) {
    return "paid";
  }
  return "unknown";
}

function parseProjectType(text: string): ProjectType | undefined {
  const lower = text.toLowerCase();
  if (lower.includes("feature") || lower.includes("film") || lower.includes("short film") || lower.includes("movie")) {
    return "film";
  }
  if (lower.includes("tv") || lower.includes("television") || lower.includes("series") || lower.includes("episode") || lower.includes("pilot")) {
    return "tv";
  }
  if (lower.includes("commercial") || lower.includes("ad campaign") || lower.includes("advertisement")) {
    return "commercial";
  }
  if (lower.includes("web series") || lower.includes("webisode") || lower.includes("youtube") || lower.includes("streaming")) {
    return "web_series";
  }
  return undefined;
}

function parseUnionStatus(text: string): UnionStatus {
  const lower = text.toLowerCase();
  if (lower.includes("sag") || lower.includes("aftra") || lower.includes("sag-aftra")) {
    return "sag_aftra";
  }
  if (lower.includes("iatse") || lower.includes("union show")) {
    return "iatse";
  }
  if (lower.includes("non-union") || lower.includes("nonunion") || lower.includes("non union") || lower.includes("independent")) {
    return "non_union";
  }
  return "unknown";
}

function parseJobType(text: string, category: string): JobType {
  const lower = text.toLowerCase();
  const catLower = category.toLowerCase();

  // Check for art department / set design roles
  if (
    catLower.includes("art") ||
    lower.includes("production design") ||
    lower.includes("set design") ||
    lower.includes("art director") ||
    lower.includes("scenic") ||
    lower.includes("prop") ||
    lower.includes("carpenter") ||
    lower.includes("decorator") ||
    lower.includes("set dresser") ||
    lower.includes("art department")
  ) {
    return "set_design";
  }

  // Check for acting roles
  if (
    lower.includes("casting") ||
    lower.includes("actor") ||
    lower.includes("actress") ||
    lower.includes("talent") ||
    lower.includes("audition") ||
    lower.includes("role") ||
    lower.includes("character") ||
    lower.includes("extra") ||
    lower.includes("background")
  ) {
    return "acting";
  }

  // Default to crew for other production jobs
  return "crew";
}

function extractPostedDate(text: string): Date | undefined {
  // Try to find dates in various formats
  const patterns = [
    /posted:?\s*(\w+\s+\d{1,2},?\s*\d{4})/i,
    /(\w+\s+\d{1,2},?\s*\d{4})/,
    /(\d{1,2}\/\d{1,2}\/\d{2,4})/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const parsed = new Date(match[1]);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    }
  }
  return undefined;
}

async function scrapeListPage(url: string, category: string = ""): Promise<ScrapedGig[]> {
  const gigs: ScrapedGig[] = [];

  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AustinGigFinder/1.0; personal use)",
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    // Austin Film Meet uses WordPress - look for post articles
    $("article, .post, .entry, .job-listing").each((_, element) => {
      const $article = $(element);

      // Get the title and link
      const $titleLink = $article.find("h2 a, h3 a, .entry-title a, .post-title a").first();
      const title = $titleLink.text().trim();
      const href = $titleLink.attr("href");

      if (!title || !href) return;

      // Get excerpt/description
      const description = $article
        .find(".entry-content, .entry-summary, .excerpt, p")
        .first()
        .text()
        .trim()
        .slice(0, 1000);

      // Get date
      const dateText = $article.find("time, .date, .posted-on, .entry-date").first().text();
      const postedDate = extractPostedDate(dateText || $article.text());

      // Get category/tags for more context
      const categories = $article
        .find(".cat-links a, .tag-links a, .category a")
        .map((_, el) => $(el).text())
        .get()
        .join(" ");

      const fullText = `${title} ${description} ${categories}`;

      const gig: ScrapedGig = {
        title,
        description: description || undefined,
        jobType: parseJobType(fullText, category || categories),
        projectType: parseProjectType(fullText),
        compensation: parseCompensation(fullText),
        unionStatus: parseUnionStatus(fullText),
        location: "Austin, TX", // Austin Film Meet is Austin-focused
        sourceUrl: href,
        sourceSite: "austin_film_meet",
        postedDate,
      };

      gigs.push(gig);
    });

    // Also try finding jobs in list format
    if (gigs.length === 0) {
      $("li a, .job-item a").each((_, element) => {
        const $link = $(element);
        const href = $link.attr("href");
        const title = $link.text().trim();

        if (!href || !title || title.length < 5) return;
        if (!href.includes("austinfilmmeet.com")) return;

        gigs.push({
          title,
          jobType: parseJobType(title, category),
          projectType: parseProjectType(title),
          compensation: parseCompensation(title),
          unionStatus: parseUnionStatus(title),
          location: "Austin, TX",
          sourceUrl: href,
          sourceSite: "austin_film_meet",
        });
      });
    }
  } catch (error) {
    console.error(`Error scraping ${url}:`, error);
    throw error;
  }

  return gigs;
}

export async function scrapeArtDepartmentJobs(): Promise<ScrapedGig[]> {
  console.log("Scraping Austin Film Meet art department jobs...");

  // Scrape the main art department page
  const page1 = await scrapeListPage(ART_DEPT_URL, "art department");

  // Add a small delay before scraping page 2
  await new Promise((resolve) => setTimeout(resolve, 1500));

  // Try to get page 2 as well
  try {
    const page2 = await scrapeListPage(`${ART_DEPT_URL}page/2/`, "art department");
    return [...page1, ...page2];
  } catch {
    // Page 2 might not exist, that's okay
    return page1;
  }
}

export async function scrapeAllJobs(): Promise<ScrapedGig[]> {
  console.log("Scraping Austin Film Meet all jobs...");

  // Scrape the general jobs page
  const jobs = await scrapeListPage(ALL_JOBS_URL);

  // Add a small delay
  await new Promise((resolve) => setTimeout(resolve, 1500));

  // Also get art department specifically
  const artJobs = await scrapeArtDepartmentJobs();

  // Deduplicate by URL
  const seenUrls = new Set<string>();
  const allJobs: ScrapedGig[] = [];

  for (const job of [...artJobs, ...jobs]) {
    if (!seenUrls.has(job.sourceUrl)) {
      seenUrls.add(job.sourceUrl);
      allJobs.push(job);
    }
  }

  return allJobs;
}

export async function scrapeAll(): Promise<ScrapedGig[]> {
  return scrapeAllJobs();
}
