import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";
import { parseCVText } from "@/lib/intelligence/cv-matcher";

export async function GET() {
  try {
    const user = await ensureBootstrapped();
    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        profile: true,
        candidateSkills: true,
        cvDocuments: { orderBy: { createdAt: "desc" } },
        cvVersions: { orderBy: { updatedAt: "desc" } },
        preferences: true,
      },
    });
    return NextResponse.json({ user: fullUser });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load CV profile" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await ensureBootstrapped();
    const body = await req.json();
    const { action, fileName, rawText, versionName, targetRole, summary, skills } = body;

    if (action === "PARSE_CV") {
      const parsed = parseCVText(rawText || "");
      const doc = await prisma.cVDocument.create({
        data: {
          userId: user.id,
          fileName: fileName || "Uploaded_CV.txt",
          fileType: "TEXT",
          rawText: rawText || "",
          parsedJson: JSON.stringify(parsed),
          isMaster: true,
        },
      });

      for (const skill of parsed.skills) {
        await prisma.candidateSkill.upsert({
          where: { userId_name: { userId: user.id, name: skill } },
          update: {},
          create: { userId: user.id, name: skill, category: "Extracted" },
        });
      }

      if (parsed.estimatedYears !== null) {
        await prisma.userProfile.update({
          where: { userId: user.id },
          data: { totalExperienceYr: parsed.estimatedYears },
        });
      }

      return NextResponse.json({ document: doc, parsed });
    }

    if (action === "CREATE_VERSION") {
      const version = await prisma.cVVersion.create({
        data: {
          userId: user.id,
          name: versionName || "Tailored CV",
          targetRole: targetRole || "",
          summary: summary || "",
          skillsJson: JSON.stringify(skills || []),
          experienceJson: JSON.stringify([]),
        },
      });
      return NextResponse.json({ version });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process CV" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await ensureBootstrapped();
    const body = await req.json();
    const { profile, preferences } = body;

    if (profile) {
      await prisma.userProfile.update({
        where: { userId: user.id },
        data: {
          headline: profile.headline,
          location: profile.location,
          totalExperienceYr: profile.totalExperienceYr,
          rightToWorkStatus: profile.rightToWorkStatus,
          clearanceHeld: profile.clearanceHeld,
          preferredSalary: profile.preferredSalary,
          preferredWorkMode: profile.preferredWorkMode,
          preferredEmpType: profile.preferredEmpType,
          summary: profile.summary,
        },
      });
    }

    if (preferences) {
      await prisma.userPreference.update({
        where: { userId: user.id },
        data: {
          weightSkills: preferences.weightSkills,
          weightExperience: preferences.weightExperience,
          weightIndustry: preferences.weightIndustry,
          weightEducation: preferences.weightEducation,
          weightLocation: preferences.weightLocation,
          liveRefreshSeconds: preferences.liveRefreshSeconds,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 }
    );
  }
}
