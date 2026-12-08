import { JobSourceConnector, RawFetchedJob, isUKLocation } from "./types";

interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl: string;
  categories?: { location?: string; team?: string };
  descriptionPlain?: string;
  createdAt?: number;
}

const DEFAULT_UK_COMPANIES = ["revolut", "wise"];

export const leverConnector: JobSourceConnector = {
  key: "lever",
  name: "Lever",
  category: "ATS",
  connectionStatus: "CONNECTED",
  description: "Public Lever Postings API for UK-based employers.",
  async fetchJobs(config) {
    const companies = config?.companies
      ? config.companies.split(",").map((c) => c.trim()).filter(Boolean)
      : DEFAULT_UK_COMPANIES;

    const results: RawFetchedJob[] = [];

    for (const company of companies) {
      try {
        const res = await fetch(
          `https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!res.ok) continue;
        const postings = (await res.json()) as LeverPosting[];
        for (const p of postings) {
          const loc = p.categories?.location || "United Kingdom";
          if (!isUKLocation(loc)) continue;
          results.push({
            externalJobId: `lv-${company}-${p.id}`,
            sourceUrl: p.hostedUrl,
            applyUrl: p.applyUrl || p.hostedUrl,
            title: p.text,
            company: company.charAt(0).toUpperCase() + company.slice(1),
            location: loc,
            descriptionRaw: p.descriptionPlain || "",
            originalPostedAt: p.createdAt ? new Date(p.createdAt) : null,
          });
        }
      } catch {
        // Continue on timeout
      }
    }

    return results;
  },
};
