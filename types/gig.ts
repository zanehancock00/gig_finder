export type JobType = "acting" | "set_design" | "crew" | "art_dept";
export type ProjectType = "film" | "tv" | "commercial" | "web_series";
export type Compensation = "paid" | "unpaid" | "stipend" | "unknown";
export type UnionStatus = "sag_aftra" | "iatse" | "non_union" | "unknown";
export type SourceSite = "texas_film_commission" | "austin_film_meet" | "craigslist" | "staffmeup";

export interface ScrapedGig {
  title: string;
  description?: string;
  jobType: JobType;
  projectType?: ProjectType;
  compensation?: Compensation;
  unionStatus?: UnionStatus;
  location?: string;
  sourceUrl: string;
  sourceSite: SourceSite;
  postedDate?: Date;
}

export interface GigFilters {
  jobType?: JobType | "all";
  projectType?: ProjectType | "all";
  compensation?: Compensation | "all";
  unionStatus?: UnionStatus | "all";
  search?: string;
}
