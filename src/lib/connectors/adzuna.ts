import { JobSourceConnector, RawFetchedJob } from "./types";

interface AdzunaJob {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  description?: string;
  redirect_url: string;
  created?: string;
  salary_min?: number;
  salary_max?: number;
}

export const UK_DEFAULT_QUERIES = [
  "Data Analyst",
  "Business Analyst",
  "Business Intelligence Analyst",
  "Power BI Developer",
  "SQL Developer",
  "Python Developer",
  "Software Engineer",
  "Cloud Engineer",
  "DevOps Engineer",
  "IT Support Engineer",
  "Service Desk Analyst",
  "Cyber Security Analyst",
  "SOC Analyst",
  "Infrastructure Engineer",
  "Project Manager",
  "Product Manager",
];

export const adzunaConnector: JobSourceConnector = {
  key: "adzuna",
  name: "Adzuna UK",
  category: "JobBoard",
  connectionStatus:
    process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY
      ? "CONNECTED"
      : "REQUIRES_CREDENTIALS",
  description: "Official Adzuna UK API (requires ADZUNA_APP_ID and ADZUNA_APP_KEY).",
  async fetchJobs(config) {
    const appId = process.env.ADZUNA_APP_ID;
    const appKey = process.env.ADZUNA_APP_KEY;
    if (!appId || !appKey) return [];

    const queries = config?.queries
      ? config.queries.split(",").map((q) => q.trim()).filter(Boolean)
      : UK_DEFAULT_QUERIES.slice(0, 5);
    const location = config?.location || "uk";
    const results: RawFetchedJob[] = [];

    for (const q of queries) {
      try {
        const url = `https://api.adzuna.com/v1/api/jobs/gb/search/1?app_id=${encodeURIComponent(
          appId
        )}&app_key=${encodeURIComponent(appKey)}&results_per_page=25&what=${encodeURIComponent(
          q
        )}&where=${encodeURIComponent(location)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) continue;
        const data = (await res.json()) as { results?: AdzunaJob[] };
        for (const job of data.results || []) {
          const salaryNote =
            job.salary_min || job.salary_max
              ? ` Salary: £${job.salary_min ?? "?"} - £${job.salary_max ?? "?"}.`
              : "";
          results.push({
            externalJobId: `adzuna-${job.id}`,
            sourceUrl: job.redirect_url,
            applyUrl: job.redirect_url,
            title: job.title,
            company: job.company?.display_name || "Adzuna UK Employer",
            location: job.location?.display_name || "United Kingdom",
            descriptionRaw: (job.description || "") + salaryNote,
            originalPostedAt: job.created ? new Date(job.created) : null,
          });
        }
      } catch {
        // Continue to next query on timeout
      }
    }

    return results;
  },
};
