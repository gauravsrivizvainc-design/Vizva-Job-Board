import { JobSourceConnector, RawFetchedJob } from "./types";

interface JSearchJob {
  job_id: string;
  employer_name: string;
  job_title: string;
  job_city?: string;
  job_country?: string;
  job_description?: string;
  job_apply_link?: string;
  job_google_link?: string;
  job_posted_at_datetime_utc?: string;
  job_publisher?: string;
}

const DEFAULT_UK_QUERIES = [
  "data analyst in uk",
  "data engineer in uk",
  "software engineer in london",
];

export const jsearchConnector: JobSourceConnector = {
  key: "jsearch",
  name: "JSearch (LinkedIn / Google for Jobs)",
  category: "JobBoard",
  connectionStatus: process.env.RAPIDAPI_JSEARCH_KEY ? "CONNECTED" : "REQUIRES_CREDENTIALS",
  description: "Aggregates recent UK jobs from LinkedIn, Indeed, Glassdoor & Google for Jobs.",
  async fetchJobs() {
    const apiKey = process.env.RAPIDAPI_JSEARCH_KEY;
    if (!apiKey) return [];

    const results: RawFetchedJob[] = [];

    for (const query of DEFAULT_UK_QUERIES) {
      try {
        const url = `https://jsearch.p.rapidapi.com/search-v2?query=${encodeURIComponent(
          query
        )}&num_pages=1&country=gb&date_posted=3days`;
        const res = await fetch(url, {
          headers: {
            "x-rapidapi-host": "jsearch.p.rapidapi.com",
            "x-rapidapi-key": apiKey,
          },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as { data?: JSearchJob[] };
        for (const job of data.data || []) {
          const applyUrl = job.job_apply_link || job.job_google_link || "";
          if (!applyUrl) continue;
          const loc = [job.job_city, job.job_country].filter(Boolean).join(", ") || "United Kingdom";
          results.push({
            externalJobId: `jsearch-${job.job_id}`,
            sourceUrl: job.job_google_link || applyUrl,
            applyUrl,
            title: job.job_title,
            company: job.employer_name || "UK Employer",
            location: loc,
            descriptionRaw: job.job_description || "",
            originalPostedAt: job.job_posted_at_datetime_utc
              ? new Date(job.job_posted_at_datetime_utc)
              : null,
          });
        }
      } catch {
        // Continue to next query on timeout
      }
    }

    return results;
  },
};
