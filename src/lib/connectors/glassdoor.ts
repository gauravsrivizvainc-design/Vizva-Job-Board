import { JobSourceConnector, RawFetchedJob } from "./types";

interface GlassdoorJob {
  jobId?: string;
  jobTitle?: string;
  employerName?: string;
  locationName?: string;
  jobUrl?: string;
  description?: string;
  ageInDays?: number;
}

export const glassdoorConnector: JobSourceConnector = {
  key: "glassdoor",
  name: "Glassdoor UK",
  category: "JobBoard",
  connectionStatus: process.env.RAPIDAPI_JSEARCH_KEY ? "CONNECTED" : "REQUIRES_CREDENTIALS",
  description: "Glassdoor Real-Time API via RapidAPI for UK job listings.",
  async fetchJobs() {
    const apiKey = process.env.RAPIDAPI_JSEARCH_KEY;
    if (!apiKey) return [];

    const queries = ["data analyst", "software engineer"];
    const results: RawFetchedJob[] = [];

    for (const q of queries) {
      try {
        const url = `https://glassdoor-real-time.p.rapidapi.com/jobs/search?query=${encodeURIComponent(
          q
        )}&location=United%20Kingdom`;
        const res = await fetch(url, {
          headers: {
            "x-rapidapi-host": "glassdoor-real-time.p.rapidapi.com",
            "x-rapidapi-key": apiKey,
          },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as { data?: { jobListings?: GlassdoorJob[] } };
        for (const job of data.data?.jobListings || []) {
          if (!job.jobTitle || !job.jobUrl) continue;
          const postedAt =
            typeof job.ageInDays === "number"
              ? new Date(Date.now() - job.ageInDays * 24 * 3600 * 1000)
              : null;
          results.push({
            externalJobId: `gd-${job.jobId || job.jobTitle}`,
            sourceUrl: job.jobUrl,
            applyUrl: job.jobUrl,
            title: job.jobTitle,
            company: job.employerName || "Glassdoor Employer",
            location: job.locationName || "United Kingdom",
            descriptionRaw: job.description || "",
            originalPostedAt: postedAt,
          });
        }
      } catch {
        // Continue on timeout
      }
    }

    return results;
  },
};
