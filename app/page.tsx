"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FilterBar } from "@/components/FilterBar";
import { GigList } from "@/components/GigList";
import { LastUpdated } from "@/components/LastUpdated";
import { GigFilters } from "@/types/gig";

export default function Home() {
  const [filters, setFilters] = useState<GigFilters>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const queryClient = useQueryClient();

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/scrape", { method: "POST" });
      const data = await response.json();

      if (data.success) {
        // Invalidate queries to refresh the list
        await queryClient.invalidateQueries({ queryKey: ["gigs"] });
        await queryClient.invalidateQueries({ queryKey: ["scrapeStatus"] });
        alert(
          `Scrape complete! Found ${data.summary.totalFound} gigs (${data.summary.totalNew} new)`
        );
      } else {
        alert("Scrape completed with some errors. Check console for details.");
        console.error("Scrape errors:", data.results);
      }
    } catch (error) {
      console.error("Refresh error:", error);
      alert("Failed to refresh. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[var(--background)] border-b border-[var(--card-border)]">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <span>🎬</span> Austin Gig Finder
              </h1>
              <p className="text-sm text-[var(--muted)] mt-1">
                Film & TV opportunities in Austin, TX
              </p>
            </div>
            <div className="flex items-center gap-4">
              <LastUpdated />
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
              >
                {isRefreshing ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Refreshing...
                  </span>
                ) : (
                  "Refresh"
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-6">
          {/* Filters */}
          <FilterBar filters={filters} onFilterChange={setFilters} />

          {/* Gig List */}
          <GigList filters={filters} />
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[var(--card-border)] mt-auto">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <p className="text-xs text-center text-[var(--muted)]">
            Data sourced from{" "}
            <a
              href="https://gov.texas.gov/film/hotline"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--primary)]"
            >
              Texas Film Commission
            </a>{" "}
            and{" "}
            <a
              href="https://www.austinfilmmeet.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--primary)]"
            >
              Austin Film Meet
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
