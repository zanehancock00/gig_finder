import { prisma } from "@/lib/db";
import { scrapeAll as scrapeTFC } from "./texas-film-commission";
import { scrapeAll as scrapeAFM } from "./austin-film-meet";
import { scrapeAll as scrapeCraigslist } from "./craigslist";
import { scrapeAll as scrapeStaffMeUp } from "./staffmeup";
import { ScrapedGig, SourceSite } from "@/types/gig";

export interface ScrapeResult {
  sourceSite: SourceSite;
  status: "success" | "error";
  gigsFound: number;
  newGigs: number;
  errorMsg?: string;
}

async function saveGigs(gigs: ScrapedGig[]): Promise<number> {
  let newCount = 0;

  for (const gig of gigs) {
    try {
      // Use upsert to avoid duplicates (based on sourceUrl)
      const result = await prisma.gig.upsert({
        where: { sourceUrl: gig.sourceUrl },
        update: {
          title: gig.title,
          description: gig.description,
          jobType: gig.jobType,
          projectType: gig.projectType,
          compensation: gig.compensation,
          unionStatus: gig.unionStatus,
          location: gig.location,
          postedDate: gig.postedDate,
          isActive: true,
          scrapedAt: new Date(),
        },
        create: {
          title: gig.title,
          description: gig.description,
          jobType: gig.jobType,
          projectType: gig.projectType,
          compensation: gig.compensation,
          unionStatus: gig.unionStatus,
          location: gig.location,
          sourceUrl: gig.sourceUrl,
          sourceSite: gig.sourceSite,
          postedDate: gig.postedDate,
          isActive: true,
        },
      });

      // Check if this was a new record by comparing scrapedAt
      const timeDiff = new Date().getTime() - result.scrapedAt.getTime();
      if (timeDiff < 1000) {
        // Created in the last second, likely new
        newCount++;
      }
    } catch (error) {
      console.error(`Error saving gig ${gig.sourceUrl}:`, error);
    }
  }

  return newCount;
}

async function logScrape(result: ScrapeResult): Promise<void> {
  await prisma.scrapeLog.create({
    data: {
      sourceSite: result.sourceSite,
      status: result.status,
      gigsFound: result.gigsFound,
      newGigs: result.newGigs,
      errorMsg: result.errorMsg,
      completedAt: new Date(),
    },
  });
}

export async function scrapeTexasFilmCommission(): Promise<ScrapeResult> {
  const result: ScrapeResult = {
    sourceSite: "texas_film_commission",
    status: "success",
    gigsFound: 0,
    newGigs: 0,
  };

  try {
    console.log("Starting Texas Film Commission scrape...");
    const gigs = await scrapeTFC(false); // Don't fetch details for faster initial scrape
    result.gigsFound = gigs.length;
    result.newGigs = await saveGigs(gigs);
    console.log(`TFC: Found ${gigs.length} gigs, ${result.newGigs} new`);
  } catch (error) {
    result.status = "error";
    result.errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("TFC scrape error:", error);
  }

  await logScrape(result);
  return result;
}

export async function scrapeAustinFilmMeet(): Promise<ScrapeResult> {
  const result: ScrapeResult = {
    sourceSite: "austin_film_meet",
    status: "success",
    gigsFound: 0,
    newGigs: 0,
  };

  try {
    console.log("Starting Austin Film Meet scrape...");
    const gigs = await scrapeAFM();
    result.gigsFound = gigs.length;
    result.newGigs = await saveGigs(gigs);
    console.log(`AFM: Found ${gigs.length} gigs, ${result.newGigs} new`);
  } catch (error) {
    result.status = "error";
    result.errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("AFM scrape error:", error);
  }

  await logScrape(result);
  return result;
}

export async function scrapeCraigslistAustin(): Promise<ScrapeResult> {
  const result: ScrapeResult = {
    sourceSite: "craigslist",
    status: "success",
    gigsFound: 0,
    newGigs: 0,
  };

  try {
    console.log("Starting Craigslist Austin scrape...");
    const gigs = await scrapeCraigslist();
    result.gigsFound = gigs.length;
    result.newGigs = await saveGigs(gigs);
    console.log(`Craigslist: Found ${gigs.length} gigs, ${result.newGigs} new`);
  } catch (error) {
    result.status = "error";
    result.errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("Craigslist scrape error:", error);
  }

  await logScrape(result);
  return result;
}

export async function scrapeStaffMeUpAustin(): Promise<ScrapeResult> {
  const result: ScrapeResult = {
    sourceSite: "staffmeup",
    status: "success",
    gigsFound: 0,
    newGigs: 0,
  };

  try {
    console.log("Starting StaffMeUp Austin scrape...");
    const gigs = await scrapeStaffMeUp();
    result.gigsFound = gigs.length;
    result.newGigs = await saveGigs(gigs);
    console.log(`StaffMeUp: Found ${gigs.length} gigs, ${result.newGigs} new`);
  } catch (error) {
    result.status = "error";
    result.errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("StaffMeUp scrape error:", error);
  }

  await logScrape(result);
  return result;
}

export async function scrapeAll(): Promise<ScrapeResult[]> {
  console.log("Starting full scrape of all sources...");
  const startTime = Date.now();
  const results: ScrapeResult[] = [];

  // Run scrapers sequentially to be respectful to servers
  // 1. Texas Film Commission
  results.push(await scrapeTexasFilmCommission());
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // 2. Austin Film Meet
  results.push(await scrapeAustinFilmMeet());
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // 3. Craigslist Austin
  results.push(await scrapeCraigslistAustin());
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // 4. StaffMeUp
  results.push(await scrapeStaffMeUpAustin());

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  const totalFound = results.reduce((sum, r) => sum + r.gigsFound, 0);
  const totalNew = results.reduce((sum, r) => sum + r.newGigs, 0);
  console.log(`Full scrape completed in ${elapsed}s - Found ${totalFound} gigs (${totalNew} new)`);

  return results;
}

export async function getLastScrapeTime(): Promise<Date | null> {
  const lastLog = await prisma.scrapeLog.findFirst({
    where: { status: "success" },
    orderBy: { completedAt: "desc" },
  });

  return lastLog?.completedAt || null;
}

export async function markInactiveGigs(olderThanDays: number = 30): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

  const result = await prisma.gig.updateMany({
    where: {
      scrapedAt: { lt: cutoffDate },
      isActive: true,
    },
    data: { isActive: false },
  });

  return result.count;
}
