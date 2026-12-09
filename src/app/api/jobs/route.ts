import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";
import { parseJobDescription } from "@/lib/intelligence/jd-parser";
import { evaluateJobMatch } from "@/lib/intelligence/cv-matcher";
import { computeDedupeHash } from "@/lib/connectors/types";
import { greenhouseConnector } from "@/lib/connectors/greenhouse";
import { reedConnector } from "@/lib/connectors/reed";
import { ziprecruiterConnector } from "@/lib/connectors/ziprecruiter";

const importJobSchema = z.object({
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().min(1).default("United Kingdom"),
  sourceUrl: z.string().url(),
  descriptionRaw: z.string().min(1),
  originalPostedAt: z.string().optional().nullable(),
});

let serverlessCache: { timestamp: number; jobs: any[] } | null = null;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sourceFilter = searchParams.get("source") || "";
  const q = searchParams.get("q")?.trim() || "";
  const freshness = searchParams.get("freshness") || "";
  const empType = searchParams.get("employmentType") || "";
  const workModel = searchParams.get("workingModel") || "";
  const clearance = searchParams.get("clearance") || "";
  const sponsorship = searchParams.get("sponsorship") || "";
  const minMatch = parseInt(searchParams.get("minMatch") || "0", 10);
  const savedOnly = searchParams.get("savedOnly") === "true";

  try {
    const user = await ensureBootstrapped();

    let sinceDate: Date | undefined;
    const now = Date.now();
    if (freshness === "5m") sinceDate = new Date(now - 5 * 60 * 1000);
    else if (freshness === "30m") sinceDate = new Date(now - 30 * 60 * 1000);
    else if (freshness === "24h" || freshness === "today") sinceDate = new Date(now - 24 * 3600 * 1000);
    else if (freshness === "3d") sinceDate = new Date(now - 3 * 24 * 3600 * 1000);
    else if (freshness === "7d") sinceDate = new Date(now - 7 * 24 * 3600 * 1000);

    const jobs = await prisma.jobListing.findMany({
      where: {
        isActive: true,
        ...(sinceDate ? { discoveredAt: { gte: sinceDate } } : {}),
        ...(empType ? { employmentType: empType } : {}),
        ...(workModel ? { workingModel: workModel } : {}),
        ...(clearance ? { clearanceStatus: clearance } : {}),
        ...(sponsorship ? { sponsorshipStatus: sponsorship } : {}),
        ...(sourceFilter ? { source: { key: sourceFilter } } : {}),
        ...(savedOnly ? { savedBy: { some: { userId: user.id } } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { company: { contains: q } },
                { location: { contains: q } },
                { descriptionRaw: { contains: q } },
                { skills: { some: { name: { contains: q } } } },
              ],
            }
          : {}),
      },
      include: {
        source: true,
        skills: true,
        requirements: true,
        matchResults: { where: { userId: user.id } },
        recommendations: { where: { userId: user.id } },
        savedBy: { where: { userId: user.id } },
        applications: { where: { userId: user.id } },
      },
      orderBy: { discoveredAt: "desc" },
      take: 500,
    });

    const filtered = minMatch > 0
      ? jobs.filter((j) => (j.matchResults[0]?.overallScore ?? 0) >= minMatch)
      : jobs;

    const sorted = [...filtered].sort((a, b) => {
      const timeA = new Date(a.originalPostedAt || a.discoveredAt).getTime();
      const timeB = new Date(b.originalPostedAt || b.discoveredAt).getTime();
      return timeB - timeA;
    });

    return NextResponse.json({ jobs: sorted });
  } catch {
    // Fallback for read-only serverless environments (e.g. Vercel without external DB):
    // Fetch live jobs directly from Greenhouse & Reed and score them in-memory.
    try {
      const [ghJobs, reedJobs, zrJobs] = await Promise.all([
        greenhouseConnector.fetchJobs().catch(() => []),
        reedConnector.fetchJobs().catch(() => []),
        ziprecruiterConnector.fetchJobs().catch(() => []),
      ]);
      const combined = [];
      const maxLen = Math.max(zrJobs.length, reedJobs.length, ghJobs.length);
      for (let i = 0; i < maxLen && combined.length < 250; i++) {
        if (i < zrJobs.length) combined.push(zrJobs[i]);
        if (i < ghJobs.length) combined.push(ghJobs[i]);
        if (i < reedJobs.length) combined.push(reedJobs[i]);
      }
      const liveJobs = combined
        .map((rj, idx) => {
          const srcKey = rj.externalJobId?.startsWith("li-")
            ? "linkedin_rapid"
            : rj.externalJobId?.startsWith("ats-")
            ? "active_ats"
            : rj.externalJobId?.startsWith("jsearch-")
            ? "jsearch"
            : rj.externalJobId?.startsWith("reed-")
            ? "reed"
            : "greenhouse";
          const srcName =
            srcKey === "linkedin_rapid"
              ? "LinkedIn Jobs"
              : srcKey === "active_ats"
              ? "Active ATS DB"
              : srcKey === "jsearch"
              ? "JSearch"
              : srcKey === "reed"
              ? "Reed.co.uk"
              : "Greenhouse";
        const jd = parseJobDescription(rj.title, rj.descriptionRaw);
        const match = evaluateJobMatch(
          {
            totalExperienceYr: 5,
            location: "London, UK",
            rightToWorkStatus: "UK Citizen",
            clearanceHeld: "None",
            skills: ["Python", "SQL", "Power BI", "dbt", "AWS", "Snowflake"],
            education: ["BSc Computer Science"],
            industries: ["FinTech", "SaaS"],
          },
          {
            title: rj.title,
            location: rj.location,
            experienceMin: jd.experienceMin,
            experienceMax: jd.experienceMax,
            clearanceStatus: jd.clearanceStatus,
            clearanceType: jd.clearanceType,
            sponsorshipStatus: jd.sponsorshipStatus,
            rightToWorkStatus: jd.rightToWorkStatus,
            skills: jd.skills,
          }
        );
        return {
          id: rj.externalJobId || `live-${idx}`,
          sourceUrl: rj.sourceUrl,
          applyUrl: rj.applyUrl,
          dataOrigin: "LIVE",
          title: rj.title,
          company: rj.company,
          location: rj.location,
          salaryMin: jd.salaryMin,
          salaryMax: jd.salaryMax,
          salaryPeriod: jd.salaryPeriod,
          salaryRaw: jd.salaryRaw,
          employmentType: jd.employmentType,
          ir35Status: jd.ir35Status,
          workingModel: jd.workingModel,
          experienceMin: jd.experienceMin,
          experienceMax: jd.experienceMax,
          seniorityLevel: jd.seniorityLevel,
          clearanceStatus: jd.clearanceStatus,
          clearanceType: jd.clearanceType,
          sponsorshipStatus: jd.sponsorshipStatus,
          rightToWorkStatus: jd.rightToWorkStatus,
          descriptionRaw: rj.descriptionRaw,
          originalPostedAt: rj.originalPostedAt ? rj.originalPostedAt.toISOString() : null,
          discoveredAt: new Date().toISOString(),
          source: {
            id: srcKey,
            key: srcKey,
            name: srcName,
          },
          skills: jd.skills.map((s, i) => ({ id: `${idx}-${i}`, ...s })),
          requirements: jd.requirements.map((r, i) => ({ id: `${idx}-r-${i}`, ...r })),
          matchResults: [
            {
              ...match,
              matchingSkillsJson: JSON.stringify(match.matchingSkills),
              missingSkillsJson: JSON.stringify(match.missingSkills),
              experienceGapsJson: JSON.stringify(match.experienceGaps),
            },
          ],
          recommendations: [match.recommendation],
          savedBy: [],
          applications: [],
        };
      })
        .filter((j) => (!sourceFilter ? true : j.source.key === sourceFilter))
        .sort((a, b) => {
          const tA = new Date(a.originalPostedAt || a.discoveredAt).getTime();
          const tB = new Date(b.originalPostedAt || b.discoveredAt).getTime();
          return tB - tA;
        });
      return NextResponse.json({ jobs: liveJobs });
    } catch (fallbackErr) {
      return NextResponse.json(
        { error: fallbackErr instanceof Error ? fallbackErr.message : "Failed to load jobs" },
        { status: 500 }
      );
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsedInput = importJobSchema.safeParse(body);
    if (!parsedInput.success) {
      return NextResponse.json(
        { error: "Invalid job import payload", details: parsedInput.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsedInput.data;
    const jd = parseJobDescription(data.title, data.descriptionRaw);

    let user: Awaited<ReturnType<typeof ensureBootstrapped>> | null = null;
    try {
      user = await ensureBootstrapped();
    } catch {
      return NextResponse.json(
        {
          job: {
            id: `imported-${Date.now()}`,
            title: data.title,
            company: data.company,
            location: data.location,
            sourceUrl: data.sourceUrl,
            applyUrl: data.sourceUrl,
            dataOrigin: "IMPORTED",
          },
          jd,
        },
        { status: 201 }
      );
    }
    const directSource = await prisma.jobSource.findUnique({ where: { key: "direct" } });
    if (!directSource) {
      return NextResponse.json({ error: "Direct source not initialised" }, { status: 500 });
    }

    const dedupeHash = computeDedupeHash(data.company, data.title, data.location);
    const existing = await prisma.jobListing.findFirst({ where: { dedupeHash } });
    if (existing) {
      return NextResponse.json(
        { error: "Duplicate job detected", existingJobId: existing.id },
        { status: 409 }
      );
    }

    const job = await prisma.jobListing.create({
      data: {
        sourceId: directSource.id,
        sourceUrl: data.sourceUrl,
        applyUrl: data.sourceUrl,
        dataOrigin: "IMPORTED",
        title: data.title,
        company: data.company,
        location: data.location,
        salaryMin: jd.salaryMin,
        salaryMax: jd.salaryMax,
        salaryPeriod: jd.salaryPeriod,
        salaryRaw: jd.salaryRaw,
        employmentType: jd.employmentType,
        ir35Status: jd.ir35Status,
        workingModel: jd.workingModel,
        experienceMin: jd.experienceMin,
        experienceMax: jd.experienceMax,
        seniorityLevel: jd.seniorityLevel,
        clearanceStatus: jd.clearanceStatus,
        clearanceType: jd.clearanceType,
        sponsorshipStatus: jd.sponsorshipStatus,
        rightToWorkStatus: jd.rightToWorkStatus,
        descriptionRaw: data.descriptionRaw,
        dedupeHash,
        originalPostedAt: data.originalPostedAt ? new Date(data.originalPostedAt) : null,
        discoveredAt: new Date(),
        requirements: { create: jd.requirements },
        skills: { create: jd.skills },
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
        education: user.profile?.education ? JSON.parse(user.profile.education) : [],
        industries: user.profile?.industries ? JSON.parse(user.profile.industries) : [],
      },
      {
        title: job.title,
        location: job.location,
        experienceMin: job.experienceMin,
        experienceMax: job.experienceMax,
        clearanceStatus: job.clearanceStatus,
        clearanceType: job.clearanceType,
        sponsorshipStatus: job.sponsorshipStatus,
        rightToWorkStatus: job.rightToWorkStatus,
        skills: job.skills,
      }
    );

    await prisma.jobMatchResult.create({
      data: {
        userId: user.id,
        jobId: job.id,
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
        jobId: job.id,
        action: match.recommendation.action,
        reason: match.recommendation.reason,
      },
    });

    return NextResponse.json({ job, match }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to import job" },
      { status: 500 }
    );
  }
}
