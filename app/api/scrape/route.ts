import { NextRequest, NextResponse } from "next/server";
import { scrapeAll, getLastScrapeTime, markInactiveGigs } from "@/lib/scrapers";

// This endpoint can be called by Vercel Cron or manually
export async function POST(request: NextRequest) {
  try {
    // Optional: Verify cron secret for production
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // If CRON_SECRET is set, require it for POST requests
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("Starting scheduled scrape...");

    // Run the scrape
    const results = await scrapeAll();

    // Mark old gigs as inactive
    const markedInactive = await markInactiveGigs(30);

    // Calculate totals
    const totalFound = results.reduce((sum, r) => sum + r.gigsFound, 0);
    const totalNew = results.reduce((sum, r) => sum + r.newGigs, 0);
    const hasErrors = results.some((r) => r.status === "error");

    return NextResponse.json({
      success: !hasErrors,
      results,
      summary: {
        totalFound,
        totalNew,
        markedInactive,
      },
    });
  } catch (error) {
    console.error("Scrape error:", error);
    return NextResponse.json(
      { error: "Failed to run scrape" },
      { status: 500 }
    );
  }
}

// GET endpoint to check last scrape status
export async function GET() {
  try {
    const lastScrapeTime = await getLastScrapeTime();

    return NextResponse.json({
      lastScrapeTime,
      message: lastScrapeTime
        ? `Last successful scrape: ${lastScrapeTime.toISOString()}`
        : "No scrapes completed yet",
    });
  } catch (error) {
    console.error("Error getting scrape status:", error);
    return NextResponse.json(
      { error: "Failed to get scrape status" },
      { status: 500 }
    );
  }
}
