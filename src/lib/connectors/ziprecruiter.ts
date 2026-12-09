import { JobSourceConnector, RawFetchedJob } from "./types";

interface ZipRecruiterJob {
  id?: string;
  name?: string;
  hiring_company?: { name?: string };
  location?: string;
  url?: string;
  snippet?: string;
  posted_time?: string;
}

export const ziprecruiterConnector: JobSourceConnector = {
  key: "ziprecruiter",
  name: "ZipRecruiter UK",
  category: "JobBoard",
  connectionStatus: process.env.ZIPRECRUITER_API_KEY ? "CONNECTED" : "REQUIRES_CREDENTIALS",
  description: "ZipRecruiter UK API connector.",
  async fetchJobs() {
    const apiKey = process.env.ZIPRECRUITER_API_KEY;
    if (!apiKey) return [];

    try {
      const url = `https://api.ziprecruiter.com/jobs/v1?search=data+engineer&location=London,+UK&jobs_per_page=25&api_key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return [];
      const data = (await res.json()) as { jobs?: ZipRecruiterJob[] };
      return (data.jobs || [])
        .filter((j) => j.name && j.url)
        .map((j) => ({
          externalJobId: `zr-${j.id || j.url}`,
          sourceUrl: j.url!,
          applyUrl: j.url!,
          title: j.name!,
          company: j.hiring_company?.name || "ZipRecruiter Employer",
          location: j.location || "United Kingdom",
          descriptionRaw: j.snippet || "",
          originalPostedAt: j.posted_time ? new Date(j.posted_time) : null,
        }));
    } catch {
      return [];
    }
  },
};
