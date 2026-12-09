export type RequirementStatus =
  | "REQUIRED"
  | "PREFERRED"
  | "NOT_MENTIONED"
  | "NEEDS_VERIFICATION";

export type RequirementCategory =
  | "EXPERIENCE"
  | "CLEARANCE"
  | "IMMIGRATION"
  | "EMPLOYMENT"
  | "TECHNICAL"
  | "OTHER";

export interface ExtractedRequirement {
  category: RequirementCategory;
  extractedVal: string;
  status: RequirementStatus;
  evidenceText: string;
  confidence: number;
}

export interface ExtractedSkill {
  name: string;
  category: "Language" | "Framework" | "Cloud" | "Tool" | "Certification" | "Domain";
  isMandatory: boolean;
}

export interface ParsedJD {
  experienceMin: number | null;
  experienceMax: number | null;
  seniorityLevel: string;
  clearanceStatus: RequirementStatus;
  clearanceType: string | null;
  sponsorshipStatus: "AVAILABLE" | "NOT_AVAILABLE" | "NOT_MENTIONED" | "NEEDS_VERIFICATION";
  rightToWorkStatus: "REQUIRED" | "NOT_MENTIONED" | "NEEDS_VERIFICATION";
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: "YEAR" | "DAY" | "HOUR" | null;
  salaryRaw: string | null;
  employmentType: string;
  ir35Status: string;
  workingModel: string;
  skills: ExtractedSkill[];
  requirements: ExtractedRequirement[];
}

const SKILL_DICTIONARY: Array<{
  name: string;
  pattern: RegExp;
  category: ExtractedSkill["category"];
}> = [
  { name: "Python", pattern: /\bpython\b/i, category: "Language" },
  { name: "TypeScript", pattern: /\btypescript\b/i, category: "Language" },
  { name: "JavaScript", pattern: /\bjavascript\b/i, category: "Language" },
  { name: "SQL", pattern: /\bsql\b/i, category: "Language" },
  { name: "Java", pattern: /\bjava\b/i, category: "Language" },
  { name: "C#", pattern: /\bc#\b|\.net\b/i, category: "Language" },
  { name: "Go", pattern: /\bgolang\b|\bgo\s+(?:programming|developer|engineer)\b/i, category: "Language" },
  { name: "R", pattern: /\br\s+(?:programming|studio|language)\b/i, category: "Language" },
  { name: "React", pattern: /\breact(?:\.js)?\b/i, category: "Framework" },
  { name: "Next.js", pattern: /\bnext\.?js\b/i, category: "Framework" },
  { name: "Node.js", pattern: /\bnode\.?js\b/i, category: "Framework" },
  { name: "Django", pattern: /\bdjango\b/i, category: "Framework" },
  { name: "FastAPI", pattern: /\bfastapi\b/i, category: "Framework" },
  { name: "Spring Boot", pattern: /\bspring\s+boot\b/i, category: "Framework" },
  { name: "AWS", pattern: /\baws\b|amazon web services/i, category: "Cloud" },
  { name: "Azure", pattern: /\bazure\b/i, category: "Cloud" },
  { name: "GCP", pattern: /\bgcp\b|google cloud/i, category: "Cloud" },
  { name: "Kubernetes", pattern: /\bkubernetes\b|\bk8s\b/i, category: "Cloud" },
  { name: "Docker", pattern: /\bdocker\b/i, category: "Tool" },
  { name: "Terraform", pattern: /\bterraform\b/i, category: "Tool" },
  { name: "Power BI", pattern: /\bpower\s*bi\b/i, category: "Tool" },
  { name: "Tableau", pattern: /\btableau\b/i, category: "Tool" },
  { name: "Snowflake", pattern: /\bsnowflake\b/i, category: "Tool" },
  { name: "dbt", pattern: /\bdbt\b/i, category: "Tool" },
  { name: "Spark", pattern: /\bapache\s+spark\b|\bpyspark\b/i, category: "Tool" },
  { name: "PostgreSQL", pattern: /\bpostgres(?:ql)?\b/i, category: "Tool" },
  { name: "Git", pattern: /\bgit\b/i, category: "Tool" },
  { name: "CI/CD", pattern: /\bci\/cd\b/i, category: "Tool" },
  { name: "GraphQL", pattern: /\bgraphql\b/i, category: "Tool" },
  { name: "Machine Learning", pattern: /\bmachine learning\b|\bml\b/i, category: "Domain" },
  { name: "Data Engineering", pattern: /\bdata engineering\b/i, category: "Domain" },
  { name: "FinTech", pattern: /\bfintech\b/i, category: "Domain" },
  { name: "NHS / Healthcare", pattern: /\bnhs\b|\bhealthcare\b/i, category: "Domain" },
  { name: "Agile / Scrum", pattern: /\bagile\b|\bscrum\b/i, category: "Domain" },
];

function extractSnippet(text: string, matchIndex: number, length = 140): string {
  const start = Math.max(0, matchIndex - 40);
  const end = Math.min(text.length, matchIndex + length);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

export function parseJobDescription(title: string, description: string): ParsedJD {
  const requirements: ExtractedRequirement[] = [];
  const text = description || "";

  // 1. Experience Intelligence (NEVER infer years from title alone)
  let experienceMin: number | null = null;
  let experienceMax: number | null = null;
  const expRangeMatch = text.match(/(\d+)\s*(?:-|to|–)\s*(\d+)\s*\+?\s*years?(?:'|\s+of)?\s+(?:experience|exp)/i);
  const expMinMatch = text.match(/(?:minimum|at least|min\.?)\s*(\d+)\+?\s*years?(?:'|\s+of)?\s+(?:experience|exp)/i) ||
    text.match(/(\d+)\+\s*years?(?:'|\s+of)?\s+(?:experience|exp)/i);

  if (expRangeMatch) {
    experienceMin = parseInt(expRangeMatch[1], 10);
    experienceMax = parseInt(expRangeMatch[2], 10);
    requirements.push({
      category: "EXPERIENCE",
      extractedVal: `${experienceMin}–${experienceMax} Years`,
      status: "REQUIRED",
      evidenceText: extractSnippet(text, expRangeMatch.index ?? 0),
      confidence: 0.92,
    });
  } else if (expMinMatch) {
    experienceMin = parseInt(expMinMatch[1], 10);
    requirements.push({
      category: "EXPERIENCE",
      extractedVal: `${experienceMin}+ Years`,
      status: "REQUIRED",
      evidenceText: extractSnippet(text, expMinMatch.index ?? 0),
      confidence: 0.88,
    });
  } else {
    requirements.push({
      category: "EXPERIENCE",
      extractedVal: "Not explicitly stated in JD",
      status: "NOT_MENTIONED",
      evidenceText: "No explicit years-of-experience requirement found in job description.",
      confidence: 0.95,
    });
  }

  let seniorityLevel = "Not Mentioned";
  if (/\b(lead|principal|staff|head of)\b/i.test(title)) seniorityLevel = "Lead";
  else if (/\b(senior|sr\.?)\b/i.test(title)) seniorityLevel = "Senior";
  else if (/\b(mid[-\s]?level|intermediate)\b/i.test(title + " " + text)) seniorityLevel = "Mid-level";
  else if (/\b(junior|jr\.?|graduate|entry[-\s]?level)\b/i.test(title)) seniorityLevel = "Junior";

  // 2. Security Clearance Intelligence (NEVER infer from government employer)
  let clearanceStatus: RequirementStatus = "NOT_MENTIONED";
  let clearanceType: string | null = null;
  const clearancePatterns: Array<{ type: string; regex: RegExp }> = [
    { type: "DV", regex: /\b(dv\s*clearance|developed\s*vetting)\b/i },
    { type: "SC", regex: /\b(sc\s*clearance|security\s*check|sc\s*cleared|eligible\s*for\s*sc)\b/i },
    { type: "BPSS", regex: /\b(bpss|baseline\s*personnel\s*security\s*standard)\b/i },
    { type: "CTC", regex: /\b(ctc\s*clearance|counter\s*terrorist\s*check)\b/i },
    { type: "NPPV", regex: /\b(nppv\d?|non[-\s]?police\s*personnel\s*vetting)\b/i },
  ];

  for (const cp of clearancePatterns) {
    const m = text.match(cp.regex);
    if (m) {
      clearanceType = cp.type;
      const snippet = extractSnippet(text, m.index ?? 0);
      const isPreferred = /\b(desirable|preferred|advantage|nice to have|willing to undergo|obtainable)\b/i.test(snippet);
      clearanceStatus = isPreferred ? "PREFERRED" : "REQUIRED";
      requirements.push({
        category: "CLEARANCE",
        extractedVal: `${cp.type} Clearance`,
        status: clearanceStatus,
        evidenceText: snippet,
        confidence: 0.9,
      });
      break;
    }
  }
  if (!clearanceType) {
    requirements.push({
      category: "CLEARANCE",
      extractedVal: "Not Mentioned",
      status: "NOT_MENTIONED",
      evidenceText: "No security clearance requirement mentioned in JD.",
      confidence: 0.95,
    });
  }

  // 3. Immigration & Eligibility
  let sponsorshipStatus: ParsedJD["sponsorshipStatus"] = "NOT_MENTIONED";
  const noSponsorMatch = text.match(/\b(no\s+(?:visa\s+)?sponsorship|unable\s+to\s+sponsor|cannot\s+sponsor|do\s+not\s+offer\s+sponsorship|without\s+sponsorship)\b/i);
  const yesSponsorMatch = text.match(/\b(visa\s+sponsorship\s+(?:available|provided|offered)|skilled\s+worker\s+(?:visa\s+)?sponsorship|we\s+(?:can\s+)?sponsor\s+visas?)\b/i);

  if (noSponsorMatch) {
    sponsorshipStatus = "NOT_AVAILABLE";
    requirements.push({
      category: "IMMIGRATION",
      extractedVal: "Visa Sponsorship Not Available",
      status: "REQUIRED",
      evidenceText: extractSnippet(text, noSponsorMatch.index ?? 0),
      confidence: 0.93,
    });
  } else if (yesSponsorMatch) {
    sponsorshipStatus = "AVAILABLE";
    requirements.push({
      category: "IMMIGRATION",
      extractedVal: "Skilled Worker Sponsorship Available",
      status: "PREFERRED",
      evidenceText: extractSnippet(text, yesSponsorMatch.index ?? 0),
      confidence: 0.89,
    });
  } else {
    requirements.push({
      category: "IMMIGRATION",
      extractedVal: "Sponsorship Not Confirmed",
      status: "NOT_MENTIONED",
      evidenceText: "Visa sponsorship is not explicitly mentioned in the job description.",
      confidence: 0.95,
    });
  }

  let rightToWorkStatus: ParsedJD["rightToWorkStatus"] = "NOT_MENTIONED";
  const rtwMatch = text.match(/\b(right\s+to\s+work\s+in\s+the\s+uk|uk\s+right\s+to\s+work|british\s+citizen(?:ship)?|ilr|settled\s+status)\b/i);
  if (rtwMatch) {
    rightToWorkStatus = "REQUIRED";
    requirements.push({
      category: "IMMIGRATION",
      extractedVal: "UK Right to Work Required",
      status: "REQUIRED",
      evidenceText: extractSnippet(text, rtwMatch.index ?? 0),
      confidence: 0.91,
    });
  }

  // 4. Employment & Salary
  let salaryMin: number | null = null;
  let salaryMax: number | null = null;
  let salaryPeriod: ParsedJD["salaryPeriod"] = null;
  let salaryRaw: string | null = null;

  const annualMatch = text.match(/£\s?(\d{2,3}(?:,\d{3})?|\d{2,3}k)\s*(?:-|to|–)\s*£?\s?(\d{2,3}(?:,\d{3})?|\d{2,3}k)/i);
  const dayRateMatch = text.match(/£\s?(\d{3,4})\s*(?:-|to|–)\s*£?\s?(\d{3,4})\s*(?:per\s*day|\/day|pd)/i);

  const parseNum = (s: string) => {
    const clean = s.toLowerCase().replace(/,/g, "");
    if (clean.endsWith("k")) return parseInt(clean.slice(0, -1), 10) * 1000;
    return parseInt(clean, 10);
  };

  if (dayRateMatch) {
    salaryMin = parseInt(dayRateMatch[1], 10);
    salaryMax = parseInt(dayRateMatch[2], 10);
    salaryPeriod = "DAY";
    salaryRaw = dayRateMatch[0];
  } else if (annualMatch) {
    salaryMin = parseNum(annualMatch[1]);
    salaryMax = parseNum(annualMatch[2]);
    salaryPeriod = "YEAR";
    salaryRaw = annualMatch[0];
  }

  let employmentType = "Not Mentioned";
  if (/\b(trainee|apprentice(?:ship)?|internship)\b/i.test(title + " " + text)) employmentType = "Trainee / Apprenticeship";
  else if (/\b(permanent|perm|full[-\s]?time)\b/i.test(text)) employmentType = "Permanent";
  else if (/\b(contract|contractor|interim)\b/i.test(text)) employmentType = "Contract";
  else if (/\b(fixed[-\s]?term|ftc)\b/i.test(text)) employmentType = "Fixed-term";

  let ir35Status = "Not Mentioned";
  if (/\boutside\s+ir35\b/i.test(text)) ir35Status = "Outside IR35";
  else if (/\binside\s+ir35\b/i.test(text)) ir35Status = "Inside IR35";

  let workingModel = "Not Mentioned";
  if (/\b(hybrid)\b/i.test(text)) workingModel = "Hybrid";
  else if (/\b(remote|work\s+from\s+home|wfh)\b/i.test(text)) workingModel = "Remote";
  else if (/\b(on[-\s]?site|office[-\s]?based)\b/i.test(text)) workingModel = "Onsite";

  // 5. Technical Skills
  const skills: ExtractedSkill[] = [];
  for (const entry of SKILL_DICTIONARY) {
    const m = text.match(entry.pattern);
    if (m) {
      const snippet = extractSnippet(text, m.index ?? 0, 100);
      const isDesirable = /\b(desirable|nice to have|bonus|preferred|plus)\b/i.test(snippet);
      skills.push({
        name: entry.name,
        category: entry.category,
        isMandatory: !isDesirable,
      });
    }
  }

  return {
    experienceMin,
    experienceMax,
    seniorityLevel,
    clearanceStatus,
    clearanceType,
    sponsorshipStatus,
    rightToWorkStatus,
    salaryMin,
    salaryMax,
    salaryPeriod,
    salaryRaw,
    employmentType,
    ir35Status,
    workingModel,
    skills,
    requirements,
  };
}
