export type FreshnessCategory =
  | "JUST_POSTED"
  | "HOT"
  | "FRESH"
  | "TODAY"
  | "RECENT"
  | "THIS_WEEK"
  | "ARCHIVED"
  | "UNKNOWN";

export function classifyFreshness(originalPostedAt: Date | string | null): FreshnessCategory {
  if (!originalPostedAt) return "UNKNOWN";
  const postedMs =
    typeof originalPostedAt === "string"
      ? new Date(originalPostedAt).getTime()
      : originalPostedAt.getTime();
  if (Number.isNaN(postedMs)) return "UNKNOWN";

  const diffMins = (Date.now() - postedMs) / 60000;
  if (diffMins <= 5) return "JUST_POSTED";
  if (diffMins <= 30) return "HOT";
  if (diffMins <= 120) return "FRESH";
  if (diffMins <= 1440) return "TODAY";
  if (diffMins <= 4320) return "RECENT";
  if (diffMins <= 10080) return "THIS_WEEK";
  return "ARCHIVED";
}

export function formatUKLocalTime(date: Date | string | null): string {
  if (!date) return "Posting time unavailable";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Posting time unavailable";
  return d.toLocaleString("en-GB", { timeZone: "Europe/London" });
}
