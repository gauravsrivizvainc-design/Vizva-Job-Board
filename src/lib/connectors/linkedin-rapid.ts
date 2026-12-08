import { JobSourceConnector, RawFetchedJob } from "./types";

interface LinkedInRapidJob {
  id?: string;
  title?: string;
  organization?: string;
  locations_derived?: string[];
  url?: string;
  description_text?: string;
  date_posted?: string;
}

export const linkedinRapidConnector: JobSourceConnector = {
  key: "linkedin_rapid",
  name: "LinkedIn Jobs (24h Live API)",
  category: "JobBoard",
  connectionStatus: process.env.RAPIDAPI_JSEARCH_KEY ? "CONNECTED" : "REQUIRES_CREDENTIALS",
  description: "24h Active LinkedIn UK jobs via RapidAPI.",
  async fetchJobs() {
    const apiKey = process.env.RAPIDAPI_JSEARCH_KEY;
    if (!apiKey) return [];

    const titles = ["Data Engineer", "Data Analyst", "Software Engineer"];
    const results: RawFetchedJob[] = [];

    for (const title of titles) {
      try {
        const url = `https://linkedin-job-search-api.p.rapidapi.com/active-jb?time_frame=24h&limit=20&offset=0&description_format=text&title=${encodeURIComponent(
          title
        )}&location=${encodeURIComponent('"United Kingdom"')}`;
        const res = await fetch(url, {
          headers: {
            "x-rapidapi-host": "linkedin-job-search-api.p.rapidapi.com",
            "x-rapidapi-key": apiKey,
          },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) continue;
        const jobs = (await res.json()) as LinkedInRapidJob[];
        for (const job of jobs || []) {
          if (!job.title || !job.url) continue;
          results.push({
            externalJobId: `li-${job.id || job.url}`,
            sourceUrl: job.url,
            applyUrl: job.url,
            title: job.title,
            company: job.organization || "LinkedIn Employer",
            location: job.locations_derived?.[0] || "United Kingdom",
            descriptionRaw: job.description_text || "",
            originalPostedAt: job.date_posted ? new Date(job.date_posted) : null,
          });
        }
      } catch {
        // Continue on timeout
      }
    }

    return results;
  },
};
