import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";
import { parseCVText } from "@/lib/intelligence/cv-matcher";

async function extractTextFromFile(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    try {
      if (typeof globalThis.DOMMatrix === "undefined") {
        (globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrix {};
      }
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse");
      const data = await pdfParse(buffer);
      if (data?.text) return data.text;
    } catch {
      // Fallback: extract readable ASCII/UTF-8 text from PDF stream
    }
    return buffer.toString("latin1").replace(/[^\x20-\x7E\n]/g, " ");
  }

  if (name.endsWith(".docx")) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  }

  return buffer.toString("utf-8");
}

export async function GET(req: NextRequest) {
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
  } catch {
    // Serverless fallback: read from ukjr_profile cookie
    const profileCookie = req.cookies.get("ukjr_profile")?.value;
    if (profileCookie) {
      try {
        const parsed = JSON.parse(profileCookie);
        return NextResponse.json({
          user: {
            name: parsed.name || "Candidate",
            profile: parsed,
            candidateSkills: (parsed.skills || []).map((s: string, i: number) => ({
              id: `skill-${i}`,
              name: s,
            })),
            cvDocuments: [],
            cvVersions: [],
          },
        });
      } catch {
        // ignore invalid cookie
      }
    }
    return NextResponse.json({ user: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let rawText = "";
    let fileName = "Uploaded_CV.txt";
    let fileType = "TEXT";
    let action = "PARSE_CV";
    let versionName = "";
    let targetRole = "";
    let summary = "";
    let skillsInput: string[] = [];
    let location = "London, UK";
    let rightToWorkStatus = "UK Citizen";
    let clearanceHeld = "None";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      const pasted = formData.get("rawText") as string | null;
      location = (formData.get("location") as string) || location;
      rightToWorkStatus = (formData.get("rightToWorkStatus") as string) || rightToWorkStatus;
      clearanceHeld = (formData.get("clearanceHeld") as string) || clearanceHeld;

      if (file && file.size > 0) {
        fileName = file.name;
        fileType = file.name.toLowerCase().endsWith(".pdf")
          ? "PDF"
          : file.name.toLowerCase().endsWith(".docx")
          ? "DOCX"
          : "TEXT";
        rawText = await extractTextFromFile(file);
      } else if (pasted) {
        rawText = pasted;
      }
    } else {
      const body = await req.json();
      action = body.action || "PARSE_CV";
      fileName = body.fileName || fileName;
      rawText = body.rawText || "";
      versionName = body.versionName || "";
      targetRole = body.targetRole || "";
      summary = body.summary || "";
      skillsInput = body.skills || [];
      location = body.location || location;
      rightToWorkStatus = body.rightToWorkStatus || rightToWorkStatus;
      clearanceHeld = body.clearanceHeld || clearanceHeld;
    }

    if (action === "CREATE_VERSION") {
      try {
        const user = await ensureBootstrapped();
        const version = await prisma.cVVersion.create({
          data: {
            userId: user.id,
            name: versionName || "Tailored CV",
            targetRole,
            summary,
            skillsJson: JSON.stringify(skillsInput),
            experienceJson: JSON.stringify([]),
          },
        });
        return NextResponse.json({ version });
      } catch {
        return NextResponse.json({
          version: { id: `ver-${Date.now()}`, name: versionName || "Tailored CV", targetRole, summary },
        });
      }
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: "Please upload a PDF/DOCX file or paste CV text." }, { status: 400 });
    }

    const parsed = parseCVText(rawText);

    try {
      const user = await ensureBootstrapped();
      await prisma.cVDocument.create({
        data: {
          userId: user.id,
          fileName,
          fileType,
          rawText: rawText.slice(0, 50000),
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

      await prisma.userProfile.update({
        where: { userId: user.id },
        data: {
          totalExperienceYr: parsed.estimatedYears ?? undefined,
          location,
          rightToWorkStatus,
          clearanceHeld,
        },
      });
    } catch {
      // Serverless / read-only DB fallback: store in cookie
    }

    const profilePayload = {
      skills: parsed.skills,
      totalExperienceYr: parsed.estimatedYears,
      education: parsed.education,
      location,
      rightToWorkStatus,
      clearanceHeld,
      fileName,
    };

    const res = NextResponse.json({ parsed, profile: profilePayload });
    res.cookies.set("ukjr_profile", JSON.stringify(profilePayload), {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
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
