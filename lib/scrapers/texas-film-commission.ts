import axios from "axios";
import * as cheerio from "cheerio";
import {
  ScrapedGig,
  JobType,
  ProjectType,
  Compensation,
  UnionStatus,
} from "@/types/gig";

const BASE_URL = "https://gov.texas.gov";
const CASTING_URL = `${BASE_URL}/film/hotline/casting`;
const CREW_URL = `${BASE_URL}/film/hotline/crew`;

// Austin area keywords to filter relevant jobs
const AUSTIN_KEYWORDS = [
  "austin",
  "atx",
  "central texas",
  "round rock",
  "cedar park",
  "pflugerville",
  "georgetown",
  "san marcos",
  "bastrop",
  "dripping springs",
  "kyle",
  "buda",
  "leander",
];

function isAustinArea(text: string): boolean {
  const lowerText = text.toLowerCase();
  return AUSTIN_KEYWORDS.some((keyword) => lowerText.includes(keyword));
}

function parseCompensation(text: string): Compensation {
  const lower = text.toLowerCase();
  if (lower.includes("[paid]") || lower.includes("paid")) {
    if (lower.includes("unpaid")) return "unknown"; // both mentioned
    return "paid";
  }
  if (lower.includes("unpaid")) return "unpaid";
  if (lower.includes("stipend")) return "stipend";
  return "unknown";
}

function parseProjectType(text: string): ProjectType | undefined {
  const lower = text.toLowerCase();
  if (lower.includes("feature") || lower.includes("film") || lower.includes("short")) {
    return "film";
  }
  if (lower.includes("tv") || lower.includes("television") || lower.includes("series") || lower.includes("episode")) {
    return "tv";
  }
  if (lower.includes("commercial") || lower.includes("ad ") || lower.includes("advertisement")) {
    return "commercial";
  }
  if (lower.includes("web") || lower.includes("webisode") || lower.includes("streaming")) {
    return "web_series";
  }
  return undefined;
}

function parseUnionStatus(text: string): UnionStatus {
  const lower = text.toLowerCase();
  if (lower.includes("sag") || lower.includes("aftra") || lower.includes("sag-aftra")) {
    return "sag_aftra";
  }
  if (lower.includes("iatse") || lower.includes("union")) {
    return "iatse";
  }
  if (lower.includes("non-union") || lower.includes("nonunion") || lower.includes("non union")) {
    return "non_union";
  }
  return "unknown";
}

function extractLocation(text: string): string | undefined {
  // Try to extract location from parentheses like "(... – Location, TX)"
  const match = text.match(/[–-]\s*([^)]+(?:TX|Texas)[^)]*)\)/i);
  if (match) {
    return match[1].trim();
  }
  // Fallback: look for "Austin" or other city names
  for (const keyword of AUSTIN_KEYWORDS) {
    if (text.toLowerCase().includes(keyword)) {
      return keyword.charAt(0).toUpperCase() + keyword.slice(1) + ", TX";
    }
  }
  return undefined;
}

async function fetchJobDetail(url: string): Promise<{ description?: string; postedDate?: Date }> {
  try {
    // Add delay to be respectful
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AustinGigFinder/1.0; personal use)",
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    // Try to find description in the main content
    const description = $(".content-section p, .job-description, main p")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((text) => text.length > 20)
      .join("\n\n")
      .slice(0, 2000); // Limit description length

    // Try to find posted date
    let postedDate: Date | undefined;
    const dateText = $("time, .date, .posted-date").first().text() ||
      $("body").text().match(/posted:?\s*(\w+\s+\d+,?\s+\d{4})/i)?.[1];

    if (dateText) {
      const parsed = new Date(dateText);
      if (!isNaN(parsed.getTime())) {
        postedDate = parsed;
      }
    }

    return { description: description || undefined, postedDate };
  } catch (error) {
    console.error(`Error fetching job detail from ${url}:`, error);
    return {};
  }
}

async function scrapeListPage(
  url: string,
  jobType: JobType,
  fetchDetails: boolean = false
): Promise<ScrapedGig[]> {
  const gigs: ScrapedGig[] = [];

  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AustinGigFinder/1.0; personal use)",
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    // Find all job links - they follow pattern /film/hotline-job/
    $('a[href*="/film/hotline-job/"]').each((_, element) => {
      const $el = $(element);
      const href = $el.attr("href");
      const text = $el.text().trim();

      if (!href || !text) return;

      // Build full URL
      const sourceUrl = href.startsWith("http") ? href : `${BASE_URL}${href}`;

      // Parse the link text for details
      // Format typically: "Title [Paid] (Project Type – Location, TX)"
      const titleMatch = text.match(/^([^[\(]+)/);
      const title = titleMatch ? titleMatch[1].trim() : text;

      const compensation = parseCompensation(text);
      const projectType = parseProjectType(text);
      const unionStatus = parseUnionStatus(text);
      const location = extractLocation(text);

      // Only include if it appears to be Austin area
      // Note: We'll be more lenient and include jobs without location
      // since they might still be relevant, but prioritize Austin ones
      const isAustin = isAustinArea(text);

      // For now, include all jobs but mark location appropriately
      // Users can filter later
      gigs.push({
        title,
        jobType,
        projectType,
        compensation,
        unionStatus,
        location: location || (isAustin ? "Austin Area, TX" : undefined),
        sourceUrl,
        sourceSite: "texas_film_commission",
      });
    });

    // Optionally fetch details for each job (slower but more data)
    if (fetchDetails) {
      for (const gig of gigs) {
        const details = await fetchJobDetail(gig.sourceUrl);
        gig.description = details.description;
        gig.postedDate = details.postedDate;
      }
    }

  } catch (error) {
    console.error(`Error scraping ${url}:`, error);
    throw error;
  }

  return gigs;
}

export async function scrapeCastingCalls(fetchDetails: boolean = false): Promise<ScrapedGig[]> {
  console.log("Scraping Texas Film Commission casting calls...");
  return scrapeListPage(CASTING_URL, "acting", fetchDetails);
}

export async function scrapeCrewCalls(fetchDetails: boolean = false): Promise<ScrapedGig[]> {
  console.log("Scraping Texas Film Commission crew calls...");
  const gigs = await scrapeListPage(CREW_URL, "crew", fetchDetails);

  // Try to identify set design / art department jobs
  return gigs.map((gig) => {
    const lowerTitle = gig.title.toLowerCase();
    if (
      lowerTitle.includes("art") ||
      lowerTitle.includes("set") ||
      lowerTitle.includes("production design") ||
      lowerTitle.includes("scenic") ||
      lowerTitle.includes("prop") ||
      lowerTitle.includes("carpenter") ||
      lowerTitle.includes("decorator")
    ) {
      return { ...gig, jobType: "set_design" as JobType };
    }
    return gig;
  });
}

export async function scrapeAll(fetchDetails: boolean = false): Promise<ScrapedGig[]> {
  const [castingGigs, crewGigs] = await Promise.all([
    scrapeCastingCalls(fetchDetails),
    scrapeCrewCalls(fetchDetails),
  ]);

  return [...castingGigs, ...crewGigs];
}
