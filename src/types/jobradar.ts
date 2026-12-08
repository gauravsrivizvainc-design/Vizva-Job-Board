export interface JobSkillDTO {
  id: string;
  name: string;
  category: string;
  isMandatory: boolean;
}

export interface JobRequirementDTO {
  id: string;
  category: string;
  extractedVal: string;
  status: string;
  evidenceText: string;
  confidence: number;
}

export interface JobMatchDTO {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  industryScore: number;
  educationScore: number;
  locationScore: number;
  eligibilityStatus: string;
  matchingSkillsJson: string;
  missingSkillsJson: string;
  experienceGapsJson: string;
  eligibilityNotes: string | null;
}

export interface JobRecommendationDTO {
  action: string;
  reason: string;
}

export interface JobListingDTO {
  id: string;
  sourceUrl: string;
  applyUrl: string;
  dataOrigin: "LIVE" | "IMPORTED" | "DEMO";
  title: string;
  company: string;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: string | null;
  salaryRaw: string | null;
  employmentType: string | null;
  ir35Status: string | null;
  workingModel: string | null;
  experienceMin: number | null;
  experienceMax: number | null;
  seniorityLevel: string | null;
  clearanceStatus: string;
  clearanceType: string | null;
  sponsorshipStatus: string;
  rightToWorkStatus: string;
  descriptionRaw: string;
  originalPostedAt: string | null;
  discoveredAt: string;
  source: { id: string; key: string; name: string };
  skills: JobSkillDTO[];
  requirements: JobRequirementDTO[];
  matchResults: JobMatchDTO[];
  recommendations: JobRecommendationDTO[];
  savedBy: Array<{ id: string }>;
  applications: Array<{ id: string; status: string }>;
}
