import { describe, it, expect } from "vitest";
import { classifyFreshness, formatUKLocalTime } from "../freshness";

describe("Freshness Engine", () => {
  it("classifies all 7 freshness tiers accurately without substituting discovery time", () => {
    const now = Date.now();
    expect(classifyFreshness(null)).toBe("UNKNOWN");
    expect(classifyFreshness(new Date(now - 2 * 60 * 1000))).toBe("JUST_POSTED");
    expect(classifyFreshness(new Date(now - 15 * 60 * 1000))).toBe("HOT");
    expect(classifyFreshness(new Date(now - 60 * 60 * 1000))).toBe("FRESH");
    expect(classifyFreshness(new Date(now - 5 * 3600 * 1000))).toBe("TODAY");
    expect(classifyFreshness(new Date(now - 2 * 24 * 3600 * 1000))).toBe("RECENT");
    expect(classifyFreshness(new Date(now - 5 * 24 * 3600 * 1000))).toBe("THIS_WEEK");
    expect(classifyFreshness(new Date(now - 10 * 24 * 3600 * 1000))).toBe("ARCHIVED");
  });

  it("formats UK local time and handles missing dates", () => {
    expect(formatUKLocalTime(null)).toBe("Posting time unavailable");
    expect(formatUKLocalTime("2026-12-09T08:00:00Z")).toContain("2026");
  });
});
