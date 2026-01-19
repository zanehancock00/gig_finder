import axios from "axios";
import * as cheerio from "cheerio";
import {
  ScrapedGig,
  JobType,
  ProjectType,
  Compensation,
  UnionStatus,
} from "@/types/gig";

const BASE_URL = "https://austin.craigslist.org";

// Craigslist sections relevant to film/TV
const SECTIONS = {
  talentGigs: "/search/tlg", // Talent gigs - acting, modeling, etc.
  tvFilmJobs: "/search/tfr", // TV/Film/Video/Radio jobs
};

function parseCompensation(text: string): Compensation {
  const lower = text.toLowerCase();
  if (lower.includes("paid") || lower.includes("$") || lower.match(/\d+\/day|\d+\/hr|\d+ per/)) {
    return "paid";
  }
  if (lower.includes("unpaid") || lower.includes("volunteer") || lower.includes("no pay")) {
    return "unpaid";
  }
  return "unknown";
}

function parseProjectType(text: string): ProjectType | undefined {
  const lower = text.toLowerCase();
  if (lower.includes("film") || lower.includes("movie") || lower.includes("short") || lower.includes("feature")) {
    return "film";
  }
  if (lower.includes("tv") || lower.includes("television") || lower.includes("series") || lower.includes("reality") || lower.includes("network")) {
    return "tv";
  }
  if (lower.includes("commercial") || lower.includes("ad ") || lower.includes("advertisement") || lower.includes("brand")) {
    return "commercial";
  }
  if (lower.includes("music video") || lower.includes("youtube") || lower.includes("web")) {
    return "web_series";
  }
  return undefined;
}

function parseUnionStatus(text: string): UnionStatus {
  const lower = text.toLowerCase();
  if (lower.includes("sag") || lower.includes("aftra")) {
    return "sag_aftra";
  }
  if (lower.includes("iatse") || lower.includes("union")) {
    return "iatse";
  }
  if (lower.includes("non-union") || lower.includes("nonunion")) {
    return "non_union";
  }
  return "unknown";
}

function parseJobType(text: string, section: string): JobType {
  const lower = text.toLowerCase();

  // Talent gigs section is primarily acting
  if (section === "talentGigs") {
    if (
      lower.includes("actor") ||
      lower.includes("actress") ||
      lower.includes("cast") ||
      lower.includes("role") ||
      lower.includes("talent") ||
      lower.includes("extra") ||
      lower.includes("background")
    ) {
      return "acting";
    }
    // Models doing film work
    if (lower.includes("model") && (lower.includes("film") || lower.includes("video") || lower.includes("commercial"))) {
      return "acting";
    }
  }

  // TV/Film jobs section - check for crew vs acting
  if (
    lower.includes("videographer") ||
    lower.includes("editor") ||
    lower.includes("camera") ||
    lower.includes("dp") ||
    lower.includes("cinematographer") ||
    lower.includes("producer") ||
    lower.includes("director") && !lower.includes("art director")
  ) {
    return "crew";
  }

  if (
    lower.includes("art director") ||
    lower.includes("set design") ||
    lower.includes("production design") ||
    lower.includes("prop") ||
    lower.includes("scenic")
  ) {
    return "set_design";
  }

  // Default based on section
  return section === "talentGigs" ? "acting" : "crew";
}

function extractPrice(text: string): string | undefined {
  // Look for dollar amounts
  const match = text.match(/\$[\d,]+(?:\/(?:day|hr|hour|week))?/i);
  return match ? match[0] : undefined;
}

async function scrapeSection(
  section: keyof typeof SECTIONS,
  sectionPath: string
): Promise<ScrapedGig[]> {
  const gigs: ScrapedGig[] = [];

  try {
    const url = `${BASE_URL}${sectionPath}`;
    console.log(`Scraping Craigslist ${section}: ${url}`);

    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    // Craigslist uses various listing structures
    // Try multiple selectors
    const listings = $(".cl-static-search-result, .result-row, li.cl-search-result, .posting");

    listings.each((_, element) => {
      const $el = $(element);

      // Get title and link
      const $link = $el.find("a.titlestring, a.posting-title, .result-title a, a[href*='/d/']").first();
      let title = $link.text().trim();
      let href = $link.attr("href");

      // Alternative: title might be in different element
      if (!title) {
        title = $el.find(".title, .posting-title, .label").first().text().trim();
      }

      // Get href from parent if not found
      if (!href) {
        href = $el.find("a").first().attr("href");
      }

      if (!title || !href) return;

      // Build full URL
      const sourceUrl = href.startsWith("http") ? href : `${BASE_URL}${href}`;

      // Skip if not a valid Craigslist listing URL
      if (!sourceUrl.includes("craigslist.org")) return;

      // Get metadata
      const meta = $el.find(".meta, .result-meta, .postinginfo").text();
      const location = $el.find(".location, .result-hood, .nearby").text().trim() || "Austin, TX";
      const price = $el.find(".priceinfo, .result-price").text().trim() || extractPrice(title);

      // Get date
      const dateStr = $el.find("time, .date, .datetime").attr("datetime") ||
        $el.find("time, .date").text().trim();
      let postedDate: Date | undefined;
      if (dateStr) {
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
          postedDate = parsed;
        }
      }

      const fullText = `${title} ${meta} ${price || ""}`;

      // Filter out non-film/tv related posts
      const irrelevantKeywords = [
        "survey", "research study", "focus group", "opinion",
        "drywall", "plumber", "electrician", "hvac", "roofing",
        "cleaning", "moving", "delivery", "driver", "warehouse"
      ];

      const isIrrelevant = irrelevantKeywords.some(kw => title.toLowerCase().includes(kw));
      if (isIrrelevant) return;

      const gig: ScrapedGig = {
        title: title.slice(0, 200), // Limit title length
        jobType: parseJobType(fullText, section),
        projectType: parseProjectType(fullText),
        compensation: price ? "paid" : parseCompensation(fullText),
        unionStatus: parseUnionStatus(fullText),
        location: location.replace(/[()]/g, "").trim() || "Austin, TX",
        sourceUrl,
        sourceSite: "craigslist",
        postedDate,
      };

      gigs.push(gig);
    });

  } catch (error) {
    console.error(`Error scraping Craigslist ${section}:`, error);
    throw error;
  }

  return gigs;
}

export async function scrapeTalentGigs(): Promise<ScrapedGig[]> {
  return scrapeSection("talentGigs", SECTIONS.talentGigs);
}

export async function scrapeTvFilmJobs(): Promise<ScrapedGig[]> {
  return scrapeSection("tvFilmJobs", SECTIONS.tvFilmJobs);
}

export async function scrapeAll(): Promise<ScrapedGig[]> {
  console.log("Scraping Craigslist Austin...");

  // Scrape both sections with delay between
  const talentGigs = await scrapeTalentGigs();
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const tvFilmJobs = await scrapeTvFilmJobs();

  // Deduplicate by URL
  const seenUrls = new Set<string>();
  const allGigs: ScrapedGig[] = [];

  for (const gig of [...talentGigs, ...tvFilmJobs]) {
    if (!seenUrls.has(gig.sourceUrl)) {
      seenUrls.add(gig.sourceUrl);
      allGigs.push(gig);
    }
  }

  console.log(`Craigslist: Found ${allGigs.length} gigs`);
  return allGigs;
}
