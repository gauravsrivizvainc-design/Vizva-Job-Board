export interface CandidateProfileInput {
  totalExperienceYr: number | null;
  location: string | null;
  rightToWorkStatus: string | null;
  clearanceHeld: string | null;
  skills: string[];
  education: string[];
  industries: string[];
}

export interface JobMatchInput {
  title: string;
  location: string;
  experienceMin: number | null;
  experienceMax: number | null;
  clearanceStatus: string;
  clearanceType: string | null;
  sponsorshipStatus: string;
  rightToWorkStatus: string;
  skills: Array<{ name: string; isMandatory: boolean }>;
}

export interface MatchWeights {
  skills: number;
  experience: number;
  industry: number;
  education: number;
  location: number;
}

export interface MatchEvaluation {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  industryScore: number;
  educationScore: number;
  locationScore: number;
  eligibilityStatus:
    | "CONFIRMED_MATCH"
    | "POTENTIAL_MATCH"
    | "REQUIRES_CLARIFICATION"
    | "NOT_ELIGIBLE";
  matchingSkills: string[];
  missingSkills: string[];
  experienceGaps: string[];
  eligibilityNotes: string;
  recommendation: {
    action: "APPLY_EXISTING_CV" | "TAILOR_CV" | "REVIEW_ELIGIBILITY" | "NOT_RECOMMENDED";
    reason: string;
  };
}

const DEFAULT_WEIGHTS: MatchWeights = {
  skills: 40,
  experience: 25,
  industry: 15,
  education: 10,
  location: 10,
};

export function parseCVText(rawText: string): {
  skills: string[];
  estimatedYears: number | null;
  education: string[];
} {
  const knownSkills = [
    "Python", "TypeScript", "JavaScript", "SQL", "Java", "C#", "Go", "R",
    "React", "Next.js", "Node.js", "Django", "FastAPI", "Spring Boot",
    "AWS", "Azure", "GCP", "Kubernetes", "Docker", "Terraform",
    "Power BI", "Tableau", "Snowflake", "dbt", "Spark", "PostgreSQL",
    "Git", "CI/CD", "GraphQL", "Machine Learning", "Data Engineering",
  ];

  const foundSkills = knownSkills.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(rawText);
  });

  const expMatch = rawText.match(/(\d+)\+?\s*years?\s+(?:of\s+)?experience/i);
  const estimatedYears = expMatch ? parseInt(expMatch[1], 10) : null;

  const education: string[] = [];
  if (/\b(b\.?sc|bachelor|ba\b|b\.?eng)/i.test(rawText)) education.push("Bachelor's Degree");
  if (/\b(m\.?sc|master|mba|m\.?eng)/i.test(rawText)) education.push("Master's Degree");
  if (/\b(ph\.?d|doctorate)\b/i.test(rawText)) education.push("PhD");

  return { skills: foundSkills, estimatedYears, education };
}

export function evaluateJobMatch(
  candidate: CandidateProfileInput,
  job: JobMatchInput,
  weights: MatchWeights = DEFAULT_WEIGHTS
): MatchEvaluation {
  const candidateSkillsLower = new Set(candidate.skills.map((s) => s.toLowerCase()));
  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const js of job.skills) {
    if (candidateSkillsLower.has(js.name.toLowerCase())) {
      matchingSkills.push(js.name);
    } else {
      missingSkills.push(js.name);
    }
  }

  const skillsScore =
    job.skills.length === 0
      ? 75
      : Math.round((matchingSkills.length / job.skills.length) * 100);

  let experienceScore = 80;
  const experienceGaps: string[] = [];
  if (job.experienceMin !== null) {
    if (candidate.totalExperienceYr === null) {
      experienceScore = 60;
      experienceGaps.push(`JD asks for ${job.experienceMin}+ yrs; candidate experience not set.`);
    } else if (candidate.totalExperienceYr >= job.experienceMin) {
      experienceScore = 100;
    } else {
      const diff = job.experienceMin - candidate.totalExperienceYr;
      experienceScore = Math.max(20, 100 - diff * 20);
      experienceGaps.push(
        `JD requires ${job.experienceMin}+ yrs; profile shows ${candidate.totalExperienceYr} yrs.`
      );
    }
  }

  const industryScore = candidate.industries.length > 0 ? 85 : 70;
  const educationScore = candidate.education.length > 0 ? 100 : 75;

  let locationScore = 85;
  if (candidate.location && job.location) {
    const cLoc = candidate.location.toLowerCase();
    const jLoc = job.location.toLowerCase();
    if (jLoc.includes("remote") || jLoc.includes(cLoc) || cLoc.includes(jLoc)) {
      locationScore = 100;
    } else {
      locationScore = 65;
    }
  }

  const totalWeight =
    weights.skills + weights.experience + weights.industry + weights.education + weights.location;
  const overallScore = Math.round(
    (skillsScore * weights.skills +
      experienceScore * weights.experience +
      industryScore * weights.industry +
      educationScore * weights.education +
      locationScore * weights.location) /
      (totalWeight || 100)
  );

  // Eligibility & Clearance check
  let eligibilityStatus: MatchEvaluation["eligibilityStatus"] = "CONFIRMED_MATCH";
  const notes: string[] = [];

  if (job.clearanceStatus === "REQUIRED" && job.clearanceType) {
    const held = (candidate.clearanceHeld || "None").toUpperCase();
    if (!held.includes(job.clearanceType.toUpperCase())) {
      eligibilityStatus = "REQUIRES_CLARIFICATION";
      notes.push(`Requires ${job.clearanceType} clearance (profile: ${candidate.clearanceHeld || "None"}).`);
    }
  }

  if (
    job.sponsorshipStatus === "NOT_AVAILABLE" &&
    candidate.rightToWorkStatus === "Needs Sponsorship"
  ) {
    eligibilityStatus = "NOT_ELIGIBLE";
    notes.push("Employer states no visa sponsorship; candidate requires sponsorship.");
  } else if (job.sponsorshipStatus === "NOT_MENTIONED" && candidate.rightToWorkStatus === "Needs Sponsorship") {
    if (eligibilityStatus === "CONFIRMED_MATCH") eligibilityStatus = "REQUIRES_CLARIFICATION";
    notes.push("Visa sponsorship not confirmed in JD.");
  }

  // Recommendation
  let action: MatchEvaluation["recommendation"]["action"] = "APPLY_EXISTING_CV";
  let reason = "Strong alignment with your skills and experience.";

  if (eligibilityStatus === "NOT_ELIGIBLE") {
    action = "NOT_RECOMMENDED";
    reason = notes.join(" ") || "Eligibility requirements do not match.";
  } else if (eligibilityStatus === "REQUIRES_CLARIFICATION") {
    action = "REVIEW_ELIGIBILITY";
    reason = notes.join(" ") || "Verify clearance or right-to-work requirements before applying.";
  } else if (overallScore >= 80 && missingSkills.length <= 1) {
    action = "APPLY_EXISTING_CV";
    reason = "High match score with minimal skill gaps. Ready to apply.";
  } else if (overallScore >= 55) {
    action = "TAILOR_CV";
    reason =
      missingSkills.length > 0
        ? `Emphasise relevant experience and address keywords: ${missingSkills.slice(0, 4).join(", ")}.`
        : "Tailor summary and bullet points to match JD phrasing.";
  } else {
    action = "NOT_RECOMMENDED";
    reason = "Low skill/experience alignment with this role.";
  }

  return {
    overallScore,
    skillsScore,
    experienceScore,
    industryScore,
    educationScore,
    locationScore,
    eligibilityStatus,
    matchingSkills,
    missingSkills,
    experienceGaps,
    eligibilityNotes: notes.join(" ") || "No eligibility blockers detected.",
    recommendation: { action, reason },
  };
}
