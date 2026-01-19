"use client";

import { useQuery } from "@tanstack/react-query";
import { Gig } from "@prisma/client";
import { GigCard } from "./GigCard";
import { GigFilters } from "@/types/gig";

interface GigsResponse {
  gigs: Gig[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface GigListProps {
  filters: GigFilters;
}

async function fetchGigs(filters: GigFilters): Promise<GigsResponse> {
  const params = new URLSearchParams();

  if (filters.jobType && filters.jobType !== "all") {
    params.set("jobType", filters.jobType);
  }
  if (filters.projectType && filters.projectType !== "all") {
    params.set("projectType", filters.projectType);
  }
  if (filters.compensation && filters.compensation !== "all") {
    params.set("compensation", filters.compensation);
  }
  if (filters.unionStatus && filters.unionStatus !== "all") {
    params.set("unionStatus", filters.unionStatus);
  }
  if (filters.search) {
    params.set("search", filters.search);
  }

  const response = await fetch(`/api/gigs?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to fetch gigs");
  }
  return response.json();
}

export function GigList({ filters }: GigListProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["gigs", filters],
    queryFn: () => fetchGigs(filters),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-32 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-red-600 dark:text-red-400">
          Failed to load gigs. Please try again later.
        </p>
      </div>
    );
  }

  if (!data?.gigs.length) {
    return (
      <div className="p-8 text-center bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg">
        <p className="text-[var(--muted)]">
          No gigs found matching your filters.
        </p>
        <p className="text-sm text-[var(--muted)] mt-2">
          Try adjusting your filters or run a scrape to fetch new listings.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[var(--muted)]">
        Showing {data.gigs.length} of {data.pagination.total} gigs
      </p>
      {data.gigs.map((gig) => (
        <GigCard key={gig.id} gig={gig} />
      ))}
    </div>
  );
}
