import { describe, it, expect } from "vitest";
import { searchAndSortJobs, SearchableJob } from "../job-search";
import { classifyCategory } from "../../intelligence/categories";

function makeJob(overrides: Partial<SearchableJob> & { id: string }): SearchableJob {
  return {
    title: "Data Analyst",
    company: "Example UK Ltd",
    location: "London, UK",
    descriptionRaw: "SQL Python Power BI",
    employmentType: "Permanent",
    workingModel: "Hybrid",
    clearanceStatus: "NOT_MENTIONED",
    sponsorshipStatus: "NOT_MENTIONED",
    salaryMin: 50000,
    salaryMax: 60000,
    originalPostedAt: new Date().toISOString(),
    discoveredAt: new Date().toISOString(),
    dataOrigin: "LIVE",
    source: { key: "reed", name: "Reed.co.uk" },
    skills: [{ name: "SQL" }, { name: "Python" }],
    matchResults: [{ overallScore: 85 }],
    ...overrides,
  };
}

describe("UK JobRadar Audit Regression Suite", () => {
  it("Test 1: Job posted 8 days ago must NOT appear in Live Jobs", () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString();
    const recent = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const res = searchAndSortJobs(
      [makeJob({ id: "old", originalPostedAt: eightDaysAgo }), makeJob({ id: "new", originalPostedAt: recent })],
      { liveOnly: true }
    );
    expect(res.items.map((j) => j.id)).toEqual(["new"]);
  });

  it("Test 2: Job posted 2 minutes ago appears at the top of Latest Posted", () => {
    const twoMins = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const twoHours = new Date(Date.now() - 120 * 60 * 1000).toISOString();
    const res = searchAndSortJobs(
      [makeJob({ id: "older", originalPostedAt: twoHours }), makeJob({ id: "newest", originalPostedAt: twoMins })],
      { sort: "latest_posted" }
    );
    expect(res.items[0].id).toBe("newest");
  });

  it("Test 3 & 10: Missing originalPostedAt is never treated as current date", () => {
    const realRecent = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = searchAndSortJobs(
      [makeJob({ id: "unknown", originalPostedAt: null }), makeJob({ id: "real", originalPostedAt: realRecent })],
      { liveOnly: true, sort: "latest_posted" }
    );
    expect(res.items.map((j) => j.id)).toEqual(["real"]);
  });

  it("Test 4 & 5: Manually imported job appears in search and under its assigned category", () => {
    const imported = makeJob({
      id: "imp-1",
      title: "Senior Cloud Engineer",
      descriptionRaw: "Terraform AWS Kubernetes",
      dataOrigin: "IMPORTED",
    });
    const cat = classifyCategory(imported.title, imported.descriptionRaw);
    expect(cat.categoryId).toBe("cloud-devops");

    const res = searchAndSortJobs([imported], { q: "Terraform", categoryId: "cloud-devops" });
    expect(res.items.map((j) => j.id)).toEqual(["imp-1"]);
  });

  it("Test 6: Category + location + date filters work simultaneously", () => {
    const match = makeJob({
      id: "match",
      title: "Data Analyst",
      location: "London, UK",
      originalPostedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    });
    const wrongLoc = makeJob({ id: "wrong-loc", title: "Data Analyst", location: "Manchester, UK" });
    const res = searchAndSortJobs([match, wrongLoc], {
      categoryId: "data-analytics",
      q: "London",
      freshness: "7d",
    });
    expect(res.items.map((j) => j.id)).toEqual(["match"]);
  });

  it("Test 8 & 11: Pagination is deterministic and never repeats records", () => {
    const ts = new Date().toISOString();
    const jobs = ["a", "b", "c", "d"].map((id) => makeJob({ id, originalPostedAt: ts }));
    const p1 = searchAndSortJobs(jobs, { page: 1, limit: 2, sort: "latest_posted" });
    const p2 = searchAndSortJobs(jobs, { page: 2, limit: 2, sort: "latest_posted" });
    expect(p1.items.map((j) => j.id)).toEqual(["a", "b"]);
    expect(p2.items.map((j) => j.id)).toEqual(["c", "d"]);
  });
});
