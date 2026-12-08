import { JobSourceConnector, RawFetchedJob } from "./types";

interface ReedJob {
  jobId: number;
  employerName: string;
  jobTitle: string;
  locationName: string;
  minimumSalary?: number;
  maximumSalary?: number;
  currency?: string;
  date?: string;
  jobDescription?: string;
  jobUrl: string;
}

const DEFAULT_REED_QUERIES = [
  "data analyst",
  "data engineer",
  "software engineer",
  "cloud engineer",
  "product manager",
];

export const reedConnector: JobSourceConnector = {
  key: "reed",
  name: "Reed.co.uk",
  category: "JobBoard",
  connectionStatus: process.env.REED_API_KEY ? "CONNECTED" : "REQUIRES_CREDENTIALS",
  description: "Official Reed.co.uk Developer API for UK jobs across all sectors.",
  async fetchJobs() {
    const apiKey = process.env.REED_API_KEY;
    if (!apiKey) return [];

    const authHeader = "Basic " + Buffer.from(`${apiKey}:`).toString("base64");
    const results: RawFetchedJob[] = [];

    for (const keywords of DEFAULT_REED_QUERIES) {
      try {
        const url = `https://www.reed.co.uk/api/1.0/search?keywords=${encodeURIComponent(keywords)}&resultsToTake=100`;
        const res = await fetch(url, {
          headers: { Authorization: authHeader },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as { results?: ReedJob[] };
        for (const job of data.results || []) {
          const salaryNote =
            job.minimumSalary || job.maximumSalary
              ? ` Salary: £${job.minimumSalary ?? "?"} - £${job.maximumSalary ?? "?"}.`
              : "";
          results.push({
            externalJobId: `reed-${job.jobId}`,
            sourceUrl: job.jobUrl,
            applyUrl: job.jobUrl,
            title: job.jobTitle,
            company: job.employerName || "Reed Employer",
            location: job.locationName || "United Kingdom",
            descriptionRaw: (job.jobDescription || "") + salaryNote,
            originalPostedAt: job.date ? new Date(job.date.split("/").reverse().join("-")) : null,
          });
        }
      } catch {
        // Continue to next query on timeout
      }
    }

    return results;
  },
};
