import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";
import { parseJobDescription } from "@/lib/intelligence/jd-parser";
import { evaluateJobMatch } from "@/lib/intelligence/cv-matcher";
import { computeDedupeHash } from "@/lib/connectors/types";

function extractMeta(html: string, attr: string): string {
  const m = html.match(new RegExp(`<meta[^>]+${attr}[^>]+content=["']([^"']+)["']`, "i"));
  return m?.[1]?.trim() || "";
}

function extractTitle(html: string): string {
  const og = extractMeta(html, 'property="og:title"') || extractMeta(html, "property='og:title'");
  if (og) return og;
  const t = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return t?.[1]?.trim() || "";
}

function inferFromUrl(urlStr: string): { title: string; company: string } {
  try {
    const u = new URL(urlStr);
    const hostParts = u.hostname.replace(/^www\./, "").split(".");
    const company = hostParts[0]
      ? hostParts[0].charAt(0).toUpperCase() + hostParts[0].slice(1)
      : "External Employer";
    const slug = u.pathname.split("/").filter(Boolean).pop() || "Imported Role";
    const title = slug
      .replace(/[-_]+/g, " ")
      .replace(/\b\d{5,}\b/g, "")
      .trim() || "Imported Job";
    return { title, company };
  } catch {
    return { title: "Imported Job", company: "External Employer" };
  }
}

export async function POST(req: NextRequest) {
  try {
    const { urls } = (await req.json()) as { urls?: string[] };
    if (!Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json({ error: "Please provide at least one URL." }, { status: 400 });
    }

    const cleanUrls = urls
      .map((u) => u.trim())
      .filter((u) => u.startsWith("http://") || u.startsWith("https://"))
      .slice(0, 50);

    let user: Awaited<ReturnType<typeof ensureBootstrapped>> | null = null;
    let directSource: { id: string } | null = null;
    try {
      user = await ensureBootstrapped();
      directSource = await prisma.jobSource.findUnique({ where: { key: "direct" } });
    } catch {
      // Serverless / read-only DB fallback
    }

    let imported = 0;
    let duplicates = 0;

    for (const url of cleanUrls) {
      let { title, company } = inferFromUrl(url);
      let descriptionRaw = `Imported from ${url}`;

      try {
        const res = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; VizvaJobBoard/1.0)" },
          signal: AbortSignal.timeout(6000),
        });
        if (res.ok) {
          const html = await res.text();
          const pageTitle = extractTitle(html);
          const desc =
            extractMeta(html, 'property="og:description"') ||
            extractMeta(html, 'name="description"');
          if (pageTitle) title = pageTitle.split("|")[0].split(" - ")[0].trim();
          if (desc) descriptionRaw = desc;
        }
      } catch {
        // If remote site blocks server fetch, still import with URL-inferred metadata
      }

      const jd = parseJobDescription(title, descriptionRaw);

      if (!user || !directSource) {
        imported++;
        continue;
      }

      const dedupeHash = computeDedupeHash(company, title, "United Kingdom");
      const exists = await prisma.jobListing.findFirst({ where: { dedupeHash } });
      if (exists) {
        duplicates++;
        continue;
      }

      const job = await prisma.jobListing.create({
        data: {
          sourceId: directSource.id,
          sourceUrl: url,
          applyUrl: url,
          dataOrigin: "IMPORTED",
          title,
          company,
          location: "United Kingdom",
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
          descriptionRaw,
          dedupeHash,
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

      imported++;
    }

    return NextResponse.json({ imported, duplicates, total: cleanUrls.length }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk import failed" },
      { status: 500 }
    );
  }
}
