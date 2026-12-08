import crypto from "crypto";

export type ConnectionStatus =
  | "CONNECTED"
  | "REQUIRES_CREDENTIALS"
  | "PARTNER_API_ONLY"
  | "MANUAL_IMPORT_ONLY";

export interface RawFetchedJob {
  externalJobId: string;
  sourceUrl: string;
  applyUrl: string;
  title: string;
  company: string;
  location: string;
  descriptionRaw: string;
  originalPostedAt: Date | null;
}

export interface JobSourceConnector {
  key: string;
  name: string;
  category: "ATS" | "JobBoard" | "Government" | "Direct";
  connectionStatus: ConnectionStatus;
  description: string;
  fetchJobs(config?: Record<string, string>): Promise<RawFetchedJob[]>;
}

export function computeDedupeHash(
  company: string,
  title: string,
  location: string
): string {
  const normalized = [
    company.toLowerCase().replace(/[^a-z0-9]/g, ""),
    title.toLowerCase().replace(/[^a-z0-9]/g, ""),
    location.toLowerCase().split(",")[0].replace(/[^a-z0-9]/g, ""),
  ].join("|");
  return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 24);
}

export function isUKLocation(location: string): boolean {
  const loc = location.toLowerCase();
  return (
    loc.includes("uk") ||
    loc.includes("united kingdom") ||
    loc.includes("london") ||
    loc.includes("manchester") ||
    loc.includes("birmingham") ||
    loc.includes("edinburgh") ||
    loc.includes("bristol") ||
    loc.includes("leeds") ||
    loc.includes("glasgow") ||
    loc.includes("cambridge") ||
    loc.includes("oxford") ||
    loc.includes("remote")
  );
}
