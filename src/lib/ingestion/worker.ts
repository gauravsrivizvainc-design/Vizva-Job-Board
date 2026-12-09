import { prisma } from "../prisma";
import { ensureBootstrapped } from "../bootstrap";
import { getConnector } from "../connectors/registry";
import { computeDedupeHash } from "../connectors/types";
import { parseJobDescription } from "../intelligence/jd-parser";
import { evaluateJobMatch } from "../intelligence/cv-matcher";

const activeLocks = new Set<string>();

export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 500
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) throw err;
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

export async function runIngestionCycle(sourceKey?: string) {
  const user = await ensureBootstrapped();
  const sources = await prisma.jobSource.findMany({
    where: sourceKey ? { key: sourceKey } : { connectionStatus: "CONNECTED", isEnabled: true },
  });

  const results = [];

  for (const src of sources) {
    if (activeLocks.has(src.key)) {
      results.push({ source: src.name, status: "SKIPPED_OVERLAP" });
      continue;
    }

    const connector = getConnector(src.key);
    if (!connector || connector.connectionStatus !== "CONNECTED") continue;

    activeLocks.add(src.key);
    const syncRecord = await prisma.syncHistory.create({
      data: { sourceId: src.id, status: "RUNNING" },
    });

    try {
      const config = src.configJson ? JSON.parse(src.configJson) : undefined;
      const rawJobs = await withExponentialBackoff(() => connector.fetchJobs(config));
      let jobsNew = 0;
      let jobsDuplicate = 0;

      for (const rj of rawJobs) {
        const dedupeHash = computeDedupeHash(rj.company, rj.title, rj.location);
        const exists = await prisma.jobListing.findFirst({ where: { dedupeHash } });
        if (exists) {
          jobsDuplicate++;
          continue;
        }

        const jd = parseJobDescription(rj.title, rj.descriptionRaw);
        const created = await prisma.jobListing.create({
          data: {
            sourceId: src.id,
            externalJobId: rj.externalJobId,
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
            dedupeHash,
            originalPostedAt: rj.originalPostedAt,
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

        jobsNew++;
      }

      await prisma.syncHistory.update({
        where: { id: syncRecord.id },
        data: {
          status: "SUCCESS",
          completedAt: new Date(),
          jobsFetched: rawJobs.length,
          jobsNew,
          jobsDuplicate,
        },
      });

      await prisma.jobSource.update({
        where: { id: src.id },
        data: { lastSyncAt: new Date(), lastSyncStatus: "SUCCESS", lastError: null },
      });

      results.push({ source: src.name, status: "SUCCESS", fetched: rawJobs.length, jobsNew, jobsDuplicate });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Sync failed";
      await prisma.syncHistory.update({
        where: { id: syncRecord.id },
        data: { status: "FAILED", completedAt: new Date(), errorMessage: msg },
      });
      await prisma.jobSource.update({
        where: { id: src.id },
        data: { lastSyncAt: new Date(), lastSyncStatus: "FAILED", lastError: msg },
      });
      results.push({ source: src.name, status: "FAILED", error: msg });
    } finally {
      activeLocks.delete(src.key);
    }
  }

  return results;
}
