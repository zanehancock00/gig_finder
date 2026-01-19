import axios from "axios";
import * as cheerio from "cheerio";
import {
  ScrapedGig,
  JobType,
  ProjectType,
  Compensation,
  UnionStatus,
} from "@/types/gig";

// StaffMeUp Austin jobs - city ID 131 is Austin
const AUSTIN_JOBS_URL = "https://app.staffmeup.com/jobs?city=131";

// Texas state jobs as backup (includes Austin area)
const TEXAS_JOBS_URL = "https://app.staffmeup.com/jobs?state=TX";

function parseJobType(title: string, description: string = ""): JobType {
  const text = `${title} ${description}`.toLowerCase();

  // Acting/talent roles
  if (
    text.includes("actor") ||
    text.includes("actress") ||
    text.includes("talent") ||
    text.includes("cast") ||
    text.includes("extra") ||
    text.includes("background") ||
    text.includes("stand-in")
  ) {
    return "acting";
  }

  // Art department / Set design
  if (
    text.includes("art director") ||
    text.includes("production design") ||
    text.includes("set design") ||
    text.includes("set decorator") ||
    text.includes("prop") ||
    text.includes("scenic") ||
    text.includes("art department") ||
    text.includes("set dresser") ||
    text.includes("carpenter") ||
    text.includes("paint") && text.includes("scenic")
  ) {
    return "set_design";
  }

  // Default to crew for all other production jobs
  return "crew";
}

function parseProjectType(text: string): ProjectType | undefined {
  const lower = text.toLowerCase();

  if (lower.includes("feature") || lower.includes("film") || lower.includes("movie") || lower.includes("short")) {
    return "film";
  }
  if (lower.includes("tv") || lower.includes("television") || lower.includes("series") || lower.includes("episode") || lower.includes("pilot") || lower.includes("show")) {
    return "tv";
  }
  if (lower.includes("commercial") || lower.includes("spot") || lower.includes("advertisement") || lower.includes("brand")) {
    return "commercial";
  }
  if (lower.includes("web") || lower.includes("digital") || lower.includes("streaming") || lower.includes("youtube")) {
    return "web_series";
  }

  return undefined;
}

function parseCompensation(rateText: string): Compensation {
  if (!rateText) return "unknown";

  const lower = rateText.toLowerCase();
  if (lower.includes("$") || lower.includes("/day") || lower.includes("/week") || lower.includes("/hr")) {
    return "paid";
  }
  if (lower.includes("unpaid") || lower.includes("volunteer") || lower.includes("deferred")) {
    return "unpaid";
  }
  return "unknown";
}

function parseUnionStatus(text: string): UnionStatus {
  const lower = text.toLowerCase();

  if (lower.includes("sag") || lower.includes("aftra") || lower.includes("sag-aftra")) {
    return "sag_aftra";
  }
  if (lower.includes("iatse") || lower.includes("union") && !lower.includes("non-union")) {
    return "iatse";
  }
  if (lower.includes("non-union") || lower.includes("nonunion") || lower.includes("non union")) {
    return "non_union";
  }

  return "unknown";
}

async function scrapeJobsPage(url: string): Promise<ScrapedGig[]> {
  const gigs: ScrapedGig[] = [];

  try {
    console.log(`Scraping StaffMeUp: ${url}`);

    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      timeout: 20000,
    });

    const $ = cheerio.load(response.data);

    // StaffMeUp uses structured data (JSON-LD) for job postings
    $('script[type="application/ld+json"]').each((_, element) => {
      try {
        const jsonText = $(element).html();
        if (!jsonText) return;

        const data = JSON.parse(jsonText);

        // Handle array of job postings
        const jobs = Array.isArray(data) ? data : [data];

        for (const job of jobs) {
          if (job["@type"] !== "JobPosting") continue;

          const title = job.title || "";
          const description = job.description || "";
          const location = job.jobLocation?.address?.addressLocality || "Texas";
          const state = job.jobLocation?.address?.addressRegion || "TX";

          // Filter to Texas jobs (Austin area preferred)
          const austinKeywords = ["austin", "round rock", "cedar park", "pflugerville", "georgetown", "san marcos", "bastrop", "buda", "kyle", "leander", "dripping springs"];
          const locationLower = `${location} ${state}`.toLowerCase();
          const isTexas = state.toLowerCase() === "tx" || state.toLowerCase() === "texas" || locationLower.includes("texas");
          const isAustinArea = austinKeywords.some(kw => locationLower.includes(kw));

          // Skip non-Texas jobs entirely
          if (!isTexas) continue;

          // Update location to clarify if it's Austin area or broader Texas
          const finalLocation = isAustinArea
            ? `${location}, TX`
            : `${location}, TX (Greater Texas)`;

          // Parse dates
          let postedDate: Date | undefined;
          if (job.datePosted) {
            const parsed = new Date(job.datePosted);
            if (!isNaN(parsed.getTime())) {
              postedDate = parsed;
            }
          }

          // Get rate/salary info
          const salary = job.baseSalary;
          let rateText = "";
          if (salary) {
            const value = salary.value;
            if (typeof value === "object") {
              rateText = `$${value.minValue || value.value}/${salary.unitText || "day"}`;
            } else if (value) {
              rateText = `$${value}`;
            }
          }

          // Build source URL - use job identifier or create unique hash
          let sourceUrl = job.url || job["@id"] || job.identifier;
          if (!sourceUrl || sourceUrl === "https://app.staffmeup.com/jobs") {
            // Create a unique identifier from job details
            const uniqueId = Buffer.from(`${title}-${location}-${job.hiringOrganization?.name || ""}-${job.datePosted || ""}`).toString("base64").slice(0, 20);
            sourceUrl = `https://app.staffmeup.com/jobs#${uniqueId}`;
          }

          const fullText = `${title} ${description} ${rateText}`;

          const gig: ScrapedGig = {
            title: title.slice(0, 200),
            description: description.slice(0, 500) || undefined,
            jobType: parseJobType(title, description),
            projectType: parseProjectType(fullText),
            compensation: parseCompensation(rateText),
            unionStatus: parseUnionStatus(fullText),
            location: finalLocation || "Texas",
            sourceUrl,
            sourceSite: "staffmeup",
            postedDate,
          };

          gigs.push(gig);
        }
      } catch (parseError) {
        // Skip invalid JSON
      }
    });

    // Also try parsing visible job cards if JSON-LD didn't work
    if (gigs.length === 0) {
      $(".job-card, .job-listing, [class*='job'], article").each((_, element) => {
        const $el = $(element);
        const title = $el.find("h2, h3, .job-title, .title").first().text().trim();
        const href = $el.find("a").first().attr("href");

        if (!title || !href) return;

        const location = $el.find(".location, .job-location").text().trim() || "Austin, TX";
        const rate = $el.find(".rate, .salary, .compensation").text().trim();
        const description = $el.find(".description, .job-description, p").first().text().trim();

        const sourceUrl = href.startsWith("http") ? href : `https://app.staffmeup.com${href}`;

        gigs.push({
          title: title.slice(0, 200),
          description: description.slice(0, 500) || undefined,
          jobType: parseJobType(title, description),
          projectType: parseProjectType(`${title} ${description}`),
          compensation: parseCompensation(rate),
          unionStatus: parseUnionStatus(`${title} ${description}`),
          location,
          sourceUrl,
          sourceSite: "staffmeup",
        });
      });
    }

  } catch (error) {
    console.error("Error scraping StaffMeUp:", error);
    throw error;
  }

  return gigs;
}

export async function scrapeAustinJobs(): Promise<ScrapedGig[]> {
  return scrapeJobsPage(AUSTIN_JOBS_URL);
}

export async function scrapeTexasJobs(): Promise<ScrapedGig[]> {
  const jobs = await scrapeJobsPage(TEXAS_JOBS_URL);
  // Filter to Austin area only
  const austinKeywords = ["austin", "round rock", "cedar park", "pflugerville", "georgetown", "san marcos", "bastrop"];
  return jobs.filter(job => {
    const loc = (job.location || "").toLowerCase();
    return austinKeywords.some(kw => loc.includes(kw));
  });
}

export async function scrapeAll(): Promise<ScrapedGig[]> {
  console.log("Scraping StaffMeUp Austin jobs...");

  // Try Austin-specific first, then fall back to Texas
  let gigs = await scrapeAustinJobs();

  if (gigs.length < 5) {
    console.log("Few Austin jobs found, also checking Texas listings...");
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const texasJobs = await scrapeTexasJobs();

    // Deduplicate
    const seenUrls = new Set(gigs.map(g => g.sourceUrl));
    for (const job of texasJobs) {
      if (!seenUrls.has(job.sourceUrl)) {
        gigs.push(job);
        seenUrls.add(job.sourceUrl);
      }
    }
  }

  console.log(`StaffMeUp: Found ${gigs.length} Austin-area gigs`);
  return gigs;
}
