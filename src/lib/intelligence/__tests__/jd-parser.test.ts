import { describe, it, expect } from "vitest";
import { parseJobDescription } from "../jd-parser";
import { evaluateJobMatch } from "../cv-matcher";

describe("JD Intelligence Engine", () => {
  it("extracts experience, salary, clearance, and skills with evidence", () => {
    const jd =
      "Permanent Hybrid role in London paying £55,000 - £68,000. Requires 3-5 years of experience in Python, SQL, and Power BI. Active SC Clearance is mandatory. No visa sponsorship available.";
    const parsed = parseJobDescription("Senior Data Analyst", jd);

    expect(parsed.experienceMin).toBe(3);
    expect(parsed.experienceMax).toBe(5);
    expect(parsed.salaryMin).toBe(55000);
    expect(parsed.salaryMax).toBe(68000);
    expect(parsed.clearanceStatus).toBe("REQUIRED");
    expect(parsed.clearanceType).toBe("SC");
    expect(parsed.sponsorshipStatus).toBe("NOT_AVAILABLE");
    expect(parsed.workingModel).toBe("Hybrid");
    expect(parsed.employmentType).toBe("Permanent");
    expect(parsed.skills.map((s) => s.name)).toContain("Python");
    expect(parsed.requirements.every((r) => r.evidenceText.length > 0)).toBe(true);
  });

  it("never infers SC clearance or years of experience when not mentioned", () => {
    const jd = "Work with a UK government department on cloud data pipelines using AWS and SQL.";
    const parsed = parseJobDescription("Senior Cloud Engineer", jd);

    expect(parsed.experienceMin).toBeNull();
    expect(parsed.clearanceStatus).toBe("NOT_MENTIONED");
    expect(parsed.sponsorshipStatus).toBe("NOT_MENTIONED");
  });
});

describe("CV Matching Engine", () => {
  it("scores strong matches and flags eligibility when sponsorship is unavailable", () => {
    const res = evaluateJobMatch(
      {
        totalExperienceYr: 5,
        location: "London, UK",
        rightToWorkStatus: "Needs Sponsorship",
        clearanceHeld: "None",
        skills: ["Python", "SQL", "Power BI"],
        education: ["BSc"],
        industries: ["FinTech"],
      },
      {
        title: "Senior Data Analyst",
        location: "London, UK",
        experienceMin: 3,
        experienceMax: 5,
        clearanceStatus: "NOT_MENTIONED",
        clearanceType: null,
        sponsorshipStatus: "NOT_AVAILABLE",
        rightToWorkStatus: "REQUIRED",
        skills: [
          { name: "Python", isMandatory: true },
          { name: "SQL", isMandatory: true },
        ],
      }
    );

    expect(res.skillsScore).toBe(100);
    expect(res.eligibilityStatus).toBe("NOT_ELIGIBLE");
    expect(res.recommendation.action).toBe("NOT_RECOMMENDED");
  });
});
