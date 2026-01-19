"use client";

import { GigFilters } from "@/types/gig";

interface FilterBarProps {
  filters: GigFilters;
  onFilterChange: (filters: GigFilters) => void;
}

export function FilterBar({ filters, onFilterChange }: FilterBarProps) {
  const handleChange = (key: keyof GigFilters, value: string) => {
    onFilterChange({ ...filters, [key]: value });
  };

  return (
    <div className="flex flex-wrap gap-3 p-4 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg">
      {/* Job Type */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--muted)]">
          Job Type
        </label>
        <select
          value={filters.jobType || "all"}
          onChange={(e) => handleChange("jobType", e.target.value)}
          className="px-3 py-2 bg-[var(--background)] border border-[var(--card-border)] rounded-md text-sm min-w-[140px] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        >
          <option value="all">All Types</option>
          <option value="acting">Acting</option>
          <option value="set_design">Set Design / Art Dept</option>
          <option value="crew">Other Crew</option>
        </select>
      </div>

      {/* Project Type */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--muted)]">
          Project
        </label>
        <select
          value={filters.projectType || "all"}
          onChange={(e) => handleChange("projectType", e.target.value)}
          className="px-3 py-2 bg-[var(--background)] border border-[var(--card-border)] rounded-md text-sm min-w-[140px] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        >
          <option value="all">All Projects</option>
          <option value="film">Film</option>
          <option value="tv">TV / Series</option>
          <option value="commercial">Commercial</option>
          <option value="web_series">Web Series</option>
        </select>
      </div>

      {/* Compensation */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--muted)]">
          Compensation
        </label>
        <select
          value={filters.compensation || "all"}
          onChange={(e) => handleChange("compensation", e.target.value)}
          className="px-3 py-2 bg-[var(--background)] border border-[var(--card-border)] rounded-md text-sm min-w-[140px] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        >
          <option value="all">All</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="stipend">Stipend</option>
        </select>
      </div>

      {/* Union Status */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-[var(--muted)]">
          Union Status
        </label>
        <select
          value={filters.unionStatus || "all"}
          onChange={(e) => handleChange("unionStatus", e.target.value)}
          className="px-3 py-2 bg-[var(--background)] border border-[var(--card-border)] rounded-md text-sm min-w-[140px] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        >
          <option value="all">All</option>
          <option value="sag_aftra">SAG-AFTRA</option>
          <option value="iatse">IATSE</option>
          <option value="non_union">Non-Union</option>
        </select>
      </div>

      {/* Search */}
      <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
        <label className="text-xs font-medium text-[var(--muted)]">
          Search
        </label>
        <input
          type="text"
          value={filters.search || ""}
          onChange={(e) => handleChange("search", e.target.value)}
          placeholder="Search gigs..."
          className="px-3 py-2 bg-[var(--background)] border border-[var(--card-border)] rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
      </div>
    </div>
  );
}
