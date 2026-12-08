import { prisma } from "./prisma";
import { ALL_CONNECTORS } from "./connectors/registry";
import { computeDedupeHash } from "./connectors/types";
import { parseJobDescription } from "./intelligence/jd-parser";
import { evaluateJobMatch } from "./intelligence/cv-matcher";

export async function ensureBootstrapped() {
  let user = await prisma.user.findFirst({
    where: { email: "candidate@ukjobradar.co.uk" },
    include: { profile: true, preferences: true, candidateSkills: true },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: "candidate@ukjobradar.co.uk",
        name: "Alex Mercer",
        passwordHash: "local-workspace",
        profile: {
          create: {
            headline: "Senior Data & Analytics Engineer",
            location: "London, UK",
            totalExperienceYr: 5,
            rightToWorkStatus: "UK Citizen",
            clearanceHeld: "None",
            preferredSalary: 65000,
            preferredWorkMode: "Hybrid",
            preferredEmpType: "Permanent",
            summary:
              "Data & Analytics Engineer with 5+ years of experience building scalable SQL, Python, dbt, and Power BI pipelines across UK FinTech and SaaS.",
            industries: JSON.stringify(["FinTech", "SaaS", "Data Engineering"]),
            education: JSON.stringify(["BSc Computer Science, University of Manchester"]),
          },
        },
        preferences: {
          create: {
            weightSkills: 40,
            weightExperience: 25,
            weightIndustry: 15,
            weightEducation: 10,
            weightLocation: 10,
          },
        },
        candidateSkills: {
          create: [
            { name: "Python", category: "Language", yearsUsed: 5, proficiency: "Expert" },
            { name: "SQL", category: "Language", yearsUsed: 5, proficiency: "Expert" },
            { name: "Power BI", category: "Tool", yearsUsed: 4, proficiency: "Expert" },
            { name: "dbt", category: "Tool", yearsUsed: 3, proficiency: "Proficient" },
            { name: "AWS", category: "Cloud", yearsUsed: 3, proficiency: "Proficient" },
            { name: "Snowflake", category: "Tool", yearsUsed: 2, proficiency: "Proficient" },
          ],
        },
      },
      include: { profile: true, preferences: true, candidateSkills: true },
    });
  }

  for (const conn of ALL_CONNECTORS) {
    await prisma.jobSource.upsert({
      where: { key: conn.key },
      update: {
        name: conn.name,
        category: conn.category,
        connectionStatus: conn.connectionStatus,
        isEnabled: conn.connectionStatus === "CONNECTED",
      },
      create: {
        key: conn.key,
        name: conn.name,
        category: conn.category,
        connectionStatus: conn.connectionStatus,
        isEnabled: conn.connectionStatus === "CONNECTED",
      },
    });
  }

  const jobCount = await prisma.jobListing.count();
  if (jobCount === 0) {
    const directSource = await prisma.jobSource.findUnique({ where: { key: "direct" } });
    if (directSource) {
      const now = Date.now();
      const sampleJobs = [
        {
          title: "Senior Data Analyst",
          company: "Monolith FinTech UK",
          location: "London, UK",
          url: "https://example.co.uk/jobs/senior-data-analyst",
          postedAt: new Date(now - 3 * 60 * 1000), // 3 mins ago
          description:
            "We are hiring a Senior Data Analyst (Permanent, Hybrid in London) paying £55,000 - £68,000. You will need 3-5 years of experience in SQL, Python, Power BI, and dbt. Existing UK Right to Work required; we are unable to offer visa sponsorship. SC clearance is not required.",
        },
        {
          title: "Lead Data Engineer (SC Cleared)",
          company: "GovTech Digital Services",
          location: "Bristol, UK",
          url: "https://example.co.uk/jobs/lead-data-engineer",
          postedAt: new Date(now - 22 * 60 * 1000), // 22 mins ago
          description:
            "Contract role (Outside IR35), £550 - £650 per day, Hybrid in Bristol. Requires 5+ years of experience with Python, AWS, Spark, and Terraform. Active SC Clearance is mandatory for this programme. British Citizenship or ILR required.",
        },
        {
          title: "Analytics Engineer",
          company: "NorthStar Health",
          location: "Manchester, UK (Remote)",
          url: "https://example.co.uk/jobs/analytics-engineer",
          postedAt: new Date(now - 4 * 3600 * 1000), // 4 hours ago
          description:
            "Permanent remote role, £50,000 - £62,000. Looking for 2-4 years experience with SQL, dbt, Snowflake, and Python. Tableau is desirable. Skilled Worker visa sponsorship available for exceptional candidates.",
        },
      ];

      for (let i = 0; i < sampleJobs.length; i++) {
        const sj = sampleJobs[i];
        const parsed = parseJobDescription(sj.title, sj.description);
        const created = await prisma.jobListing.create({
          data: {
            sourceId: directSource.id,
            externalJobId: `demo-${i + 1}`,
            sourceUrl: sj.url,
            applyUrl: sj.url,
            dataOrigin: "DEMO",
            title: sj.title,
            company: sj.company,
            location: sj.location,
            salaryMin: parsed.salaryMin,
            salaryMax: parsed.salaryMax,
            salaryPeriod: parsed.salaryPeriod,
            salaryRaw: parsed.salaryRaw,
            employmentType: parsed.employmentType,
            ir35Status: parsed.ir35Status,
            workingModel: parsed.workingModel,
            experienceMin: parsed.experienceMin,
            experienceMax: parsed.experienceMax,
            seniorityLevel: parsed.seniorityLevel,
            clearanceStatus: parsed.clearanceStatus,
            clearanceType: parsed.clearanceType,
            sponsorshipStatus: parsed.sponsorshipStatus,
            rightToWorkStatus: parsed.rightToWorkStatus,
            descriptionRaw: sj.description,
            dedupeHash: computeDedupeHash(sj.company, sj.title, sj.location),
            originalPostedAt: sj.postedAt,
            discoveredAt: new Date(),
            requirements: {
              create: parsed.requirements,
            },
            skills: {
              create: parsed.skills,
            },
          },
          include: { skills: true },
        });

        const match = evaluateJobMatch(
          {
            totalExperienceYr: user.profile?.totalExperienceYr ?? null,
            location: user.profile?.location ?? null,
            rightToWorkStatus: user.profile?.rightToWorkStatus ?? null,
            clearanceHeld: user.profile?.clearanceHeld ?? null,
            skills: user.candidateSkills.map((s) => s.name),
            education: ["BSc Computer Science"],
            industries: ["FinTech", "SaaS"],
          },
          {
            title: created.title,
            location: created.location,
            experienceMin: created.experienceMin,
            experienceMax: created.experienceMax,
            clearanceStatus: created.clearanceStatus,
            clearanceType: created.clearanceType,
            sponsorshipStatus: created.sponsorshipStatus,
            rightToWorkStatus: created.rightToWorkStatus,
            skills: created.skills,
          }
        );

        await prisma.jobMatchResult.create({
          data: {
            userId: user.id,
            jobId: created.id,
            overallScore: match.overallScore,
            skillsScore: match.skillsScore,
            experienceScore: match.experienceScore,
            industryScore: match.industryScore,
            educationScore: match.educationScore,
            locationScore: match.locationScore,
            eligibilityStatus: match.eligibilityStatus,
            matchingSkillsJson: JSON.stringify(match.matchingSkills),
            missingSkillsJson: JSON.stringify(match.missingSkills),
            experienceGapsJson: JSON.stringify(match.experienceGaps),
            eligibilityNotes: match.eligibilityNotes,
          },
        });

        await prisma.jobRecommendation.create({
          data: {
            userId: user.id,
            jobId: created.id,
            action: match.recommendation.action,
            reason: match.recommendation.reason,
          },
        });
      }
    }
  }

  return user;
}
