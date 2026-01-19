"use client";

import { Gig } from "@prisma/client";

interface GigCardProps {
  gig: Gig;
}

const JOB_TYPE_ICONS: Record<string, string> = {
  acting: "🎭",
  set_design: "🎨",
  art_dept: "🎨",
  crew: "🎬",
};

const JOB_TYPE_LABELS: Record<string, string> = {
  acting: "Acting",
  set_design: "Set Design",
  art_dept: "Art Dept",
  crew: "Crew",
};

const PROJECT_TYPE_LABELS: Record<string, string> = {
  film: "Film",
  tv: "TV",
  commercial: "Commercial",
  web_series: "Web Series",
};

const COMPENSATION_COLORS: Record<string, string> = {
  paid: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  unpaid: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  stipend: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  unknown: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
};

const UNION_LABELS: Record<string, string> = {
  sag_aftra: "SAG-AFTRA",
  iatse: "IATSE",
  non_union: "Non-Union",
  unknown: "",
};

const SOURCE_LABELS: Record<string, string> = {
  texas_film_commission: "Texas Film Commission",
  austin_film_meet: "Austin Film Meet",
  craigslist: "Craigslist Austin",
  staffmeup: "StaffMeUp",
};

function formatDate(date: Date | null): string {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function GigCard({ gig }: GigCardProps) {
  const icon = JOB_TYPE_ICONS[gig.jobType] || "📋";
  const jobTypeLabel = JOB_TYPE_LABELS[gig.jobType] || gig.jobType;
  const projectTypeLabel = gig.projectType
    ? PROJECT_TYPE_LABELS[gig.projectType]
    : null;
  const compensationClass =
    COMPENSATION_COLORS[gig.compensation || "unknown"];
  const unionLabel = UNION_LABELS[gig.unionStatus || "unknown"];
  const sourceLabel = SOURCE_LABELS[gig.sourceSite] || gig.sourceSite;

  return (
    <a
      href={gig.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block p-4 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg hover:border-[var(--primary)] transition-colors group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3 className="font-semibold text-lg flex items-center gap-2 group-hover:text-[var(--primary)] transition-colors">
            <span>{icon}</span>
            <span className="truncate">{gig.title}</span>
          </h3>

          {/* Tags */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {projectTypeLabel && (
              <span className="px-2 py-0.5 text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 rounded">
                {projectTypeLabel}
              </span>
            )}
            {gig.compensation && gig.compensation !== "unknown" && (
              <span
                className={`px-2 py-0.5 text-xs font-medium rounded ${compensationClass}`}
              >
                {gig.compensation.charAt(0).toUpperCase() +
                  gig.compensation.slice(1)}
              </span>
            )}
            {unionLabel && (
              <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 rounded">
                {unionLabel}
              </span>
            )}
            <span className="px-2 py-0.5 text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded">
              {jobTypeLabel}
            </span>
          </div>

          {/* Description preview */}
          {gig.description && (
            <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">
              {gig.description}
            </p>
          )}

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-[var(--muted)]">
            {gig.location && (
              <span className="flex items-center gap-1">
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                {gig.location}
              </span>
            )}
            {gig.postedDate && (
              <span className="flex items-center gap-1">
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                {formatDate(gig.postedDate)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
              {sourceLabel}
            </span>
          </div>
        </div>

        {/* Arrow */}
        <div className="flex-shrink-0 text-[var(--muted)] group-hover:text-[var(--primary)] transition-colors">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        </div>
      </div>
    </a>
  );
}
