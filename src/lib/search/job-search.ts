import { classifyCategory } from "../intelligence/categories";
import { classifyFreshness } from "../intelligence/freshness";

export type SortOption =
  | "latest_posted"
  | "recently_discovered"
  | "oldest_posted"
  | "highest_salary"
  | "lowest_salary"
  | "best_match"
  | "most_relevant";

export interface SearchFilterParams {
  q?: string;
  categoryId?: string;
  sourceKey?: string;
  freshness?: string; // "5m" | "30m" | "24h" | "3d" | "7d"
  liveOnly?: boolean;
  employmentType?: string;
  workingModel?: string;
  clearance?: string;
  sponsorship?: string;
  minMatch?: number;
  importedOnly?: boolean;
  sort?: SortOption;
  page?: number;
  limit?: number;
}

export interface SearchableJob {
  id: string;
  title: string;
  company: string;
  location: string;
  descriptionRaw: string;
  employmentType: string | null;
  workingModel: string | null;
  clearanceStatus: string;
  sponsorshipStatus: string;
  salaryMin: number | null;
  salaryMax: number | null;
  originalPostedAt: string | Date | null;
  discoveredAt: string | Date;
  dataOrigin: string;
  source: { key: string; name: string };
  skills: Array<{ name: string }>;
  matchResults: Array<{ overallScore: number }>;
  categoryId?: string;
  categoryName?: string;
}

export function searchAndSortJobs<T extends SearchableJob>(
  jobs: T[],
  params: SearchFilterParams
): { items: T[]; total: number; page: number; limit: number; totalPages: number } {
  const qLower = (params.q || "").trim().toLowerCase();
  const now = Date.now();

  const filtered = jobs.filter((job) => {
    // 1. Live Jobs rule: strictly <= 7 days based on originalPostedAt (never substitute discoveredAt)
    if (params.liveOnly) {
      const tier = classifyFreshness(job.originalPostedAt);
      if (tier === "ARCHIVED" || tier === "UNKNOWN") return false;
    }

    // 2. Freshness window filter (uses originalPostedAt; unknown dates excluded)
    if (params.freshness) {
      if (!job.originalPostedAt) return false;
      const postedMs = new Date(job.originalPostedAt).getTime();
      if (Number.isNaN(postedMs)) return false;
      const ageMs = now - postedMs;
      const maxMs =
        params.freshness === "5m"
          ? 5 * 60000
          : params.freshness === "30m"
          ? 30 * 60000
          : params.freshness === "24h" || params.freshness === "today"
          ? 24 * 3600000
          : params.freshness === "3d"
          ? 3 * 24 * 3600000
          : 7 * 24 * 3600000;
      if (ageMs > maxMs) return false;
    }

    // 3. Category filter
    if (params.categoryId) {
      const cat = job.categoryId || classifyCategory(job.title, job.descriptionRaw).categoryId;
      if (cat !== params.categoryId) return false;
    }

    // 4. Source, Employment, Work Model, Clearance, Sponsorship, Imported, Match
    if (params.sourceKey && job.source.key !== params.sourceKey) return false;
    if (params.employmentType && job.employmentType !== params.employmentType) return false;
    if (params.workingModel && job.workingModel !== params.workingModel) return false;
    if (params.clearance && job.clearanceStatus !== params.clearance) return false;
    if (params.sponsorship && job.sponsorshipStatus !== params.sponsorship) return false;
    if (params.importedOnly && job.dataOrigin !== "IMPORTED") return false;
    if (params.minMatch && params.minMatch > 0) {
      if ((job.matchResults[0]?.overallScore ?? 0) < params.minMatch) return false;
    }

    // 5. Full-text keyword search across title, company, location, description, skills
    if (qLower) {
      const skillsText = job.skills.map((s) => s.name).join(" ");
      const haystack = `${job.title} ${job.company} ${job.location} ${job.descriptionRaw} ${skillsText}`.toLowerCase();
      if (!haystack.includes(qLower)) return false;
    }

    return true;
  });

  // 6. Deterministic Sorting with stable secondary sort by `id`
  const sortMode = params.sort || "latest_posted";
  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortMode === "latest_posted") {
      const tA = a.originalPostedAt ? new Date(a.originalPostedAt).getTime() : -1;
      const tB = b.originalPostedAt ? new Date(b.originalPostedAt).getTime() : -1;
      cmp = tB - tA;
    } else if (sortMode === "recently_discovered") {
      cmp = new Date(b.discoveredAt).getTime() - new Date(a.discoveredAt).getTime();
    } else if (sortMode === "oldest_posted") {
      const tA = a.originalPostedAt ? new Date(a.originalPostedAt).getTime() : Number.MAX_SAFE_INTEGER;
      const tB = b.originalPostedAt ? new Date(b.originalPostedAt).getTime() : Number.MAX_SAFE_INTEGER;
      cmp = tA - tB;
    } else if (sortMode === "highest_salary") {
      cmp = (b.salaryMax ?? b.salaryMin ?? -1) - (a.salaryMax ?? a.salaryMin ?? -1);
    } else if (sortMode === "lowest_salary") {
      cmp = (a.salaryMin ?? a.salaryMax ?? Number.MAX_SAFE_INTEGER) - (b.salaryMin ?? b.salaryMax ?? Number.MAX_SAFE_INTEGER);
    } else if (sortMode === "best_match") {
      cmp = (b.matchResults[0]?.overallScore ?? 0) - (a.matchResults[0]?.overallScore ?? 0);
    }
    if (cmp !== 0) return cmp;
    return a.id.localeCompare(b.id);
  });

  // 7. Server-side Pagination
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(200, params.limit || 50));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = sorted.slice(start, start + limit);

  return { items, total, page, limit, totalPages };
}
