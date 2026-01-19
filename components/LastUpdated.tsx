"use client";

import { useQuery } from "@tanstack/react-query";

interface ScrapeStatus {
  lastScrapeTime: string | null;
  message: string;
}

async function fetchScrapeStatus(): Promise<ScrapeStatus> {
  const response = await fetch("/api/scrape");
  if (!response.ok) {
    throw new Error("Failed to fetch scrape status");
  }
  return response.json();
}

export function LastUpdated() {
  const { data, isLoading } = useQuery({
    queryKey: ["scrapeStatus"],
    queryFn: fetchScrapeStatus,
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return <span className="text-xs text-[var(--muted)]">Loading...</span>;
  }

  if (!data?.lastScrapeTime) {
    return (
      <span className="text-xs text-[var(--warning)]">
        No data yet - run a scrape
      </span>
    );
  }

  const lastUpdate = new Date(data.lastScrapeTime);
  const now = new Date();
  const diffHours = Math.round(
    (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60)
  );

  let timeAgo: string;
  if (diffHours < 1) {
    timeAgo = "Less than an hour ago";
  } else if (diffHours < 24) {
    timeAgo = `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  } else {
    const diffDays = Math.round(diffHours / 24);
    timeAgo = `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  }

  return (
    <span className="text-xs text-[var(--muted)]">
      Last updated: {timeAgo}
    </span>
  );
}
