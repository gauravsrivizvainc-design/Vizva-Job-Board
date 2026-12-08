import { JobSourceConnector, RawFetchedJob, isUKLocation } from "./types";

interface GreenhouseJob {
  id: number;
  title: string;
  absolute_url: string;
  location?: { name?: string };
  content?: string;
  updated_at?: string;
}

const DEFAULT_UK_BOARDS = [
  "monzo",
  "deliveroo",
  "starlingbank",
  "stripe",
  "cloudflare",
  "databricks",
  "datadog",
  "figma",
  "coinbase",
  "duolingo",
  "twilio",
  "okta",
  "airtable",
  "gocardless",
  "truelayer",
  "checkout",
  "anthropic",
  "vercel",
];

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export const greenhouseConnector: JobSourceConnector = {
  key: "greenhouse",
  name: "Greenhouse",
  category: "ATS",
  connectionStatus: "CONNECTED",
  description: "Public Greenhouse Job Board API for UK tech & enterprise employers.",
  async fetchJobs(config) {
    const boards = config?.boards
      ? config.boards.split(",").map((b) => b.trim()).filter(Boolean)
      : DEFAULT_UK_BOARDS;

    const results: RawFetchedJob[] = [];

    for (const board of boards) {
      try {
        const res = await fetch(
          `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!res.ok) continue;
        const data = (await res.json()) as { jobs?: GreenhouseJob[] };
        for (const job of data.jobs || []) {
          const loc = job.location?.name || "United Kingdom";
          if (!isUKLocation(loc)) continue;
          results.push({
            externalJobId: `gh-${board}-${job.id}`,
            sourceUrl: job.absolute_url,
            applyUrl: job.absolute_url,
            title: job.title,
            company: board.charAt(0).toUpperCase() + board.slice(1),
            location: loc,
            descriptionRaw: stripHtml(job.content || ""),
            originalPostedAt: job.updated_at ? new Date(job.updated_at) : null,
          });
        }
      } catch {
        // Continue to next board on network timeout
      }
    }

    return results;
  },
};
