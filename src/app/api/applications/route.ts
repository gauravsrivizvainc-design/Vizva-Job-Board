import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";

export async function GET() {
  try {
    const user = await ensureBootstrapped();
    const applications = await prisma.application.findMany({
      where: { userId: user.id },
      include: {
        job: { include: { source: true, matchResults: { where: { userId: user.id } } } },
        cvVersion: true,
        interviews: { orderBy: { scheduledAt: "asc" } },
        reminders: { orderBy: { remindAt: "asc" } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const savedJobs = await prisma.savedJob.findMany({
      where: { userId: user.id },
      include: { job: { include: { source: true } } },
      orderBy: { savedAt: "desc" },
    });

    return NextResponse.json({ applications, savedJobs });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load applications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await ensureBootstrapped();
    const body = await req.json();
    const { jobId, action, status, notes, cvVersionId } = body as {
      jobId: string;
      action?: "SAVE" | "UNSAVE" | "SET_STATUS";
      status?: string;
      notes?: string;
      cvVersionId?: string;
    };

    if (!jobId) {
      return NextResponse.json({ error: "jobId is required" }, { status: 400 });
    }

    if (action === "SAVE") {
      const saved = await prisma.savedJob.upsert({
        where: { userId_jobId: { userId: user.id, jobId } },
        update: { notes },
        create: { userId: user.id, jobId, notes },
      });
      return NextResponse.json({ saved });
    }

    if (action === "UNSAVE") {
      await prisma.savedJob.deleteMany({ where: { userId: user.id, jobId } });
      return NextResponse.json({ unsaved: true });
    }

    const existing = await prisma.application.findUnique({
      where: { userId_jobId: { userId: user.id, jobId } },
    });

    const targetStatus = status || "APPLIED";
    const application = await prisma.application.upsert({
      where: { userId_jobId: { userId: user.id, jobId } },
      update: {
        status: targetStatus,
        notes: notes ?? existing?.notes,
        cvVersionId: cvVersionId ?? existing?.cvVersionId,
        appliedAt: targetStatus === "APPLIED" && !existing?.appliedAt ? new Date() : existing?.appliedAt,
      },
      create: {
        userId: user.id,
        jobId,
        status: targetStatus,
        notes,
        cvVersionId,
        appliedAt: targetStatus === "APPLIED" ? new Date() : null,
      },
    });

    return NextResponse.json({
      application,
      duplicateWarning: existing && existing.status === "APPLIED" && targetStatus === "APPLIED",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update application" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await ensureBootstrapped();
    const body = await req.json();
    const { type, applicationId, stage, scheduledAt, locationOrUrl, remindAt, message } = body;

    if (type === "INTERVIEW") {
      const interview = await prisma.interviewRecord.create({
        data: {
          userId: user.id,
          applicationId,
          stage: stage || "Screening",
          scheduledAt: new Date(scheduledAt),
          locationOrUrl,
        },
      });
      await prisma.application.update({
        where: { id: applicationId },
        data: { status: "INTERVIEW" },
      });
      return NextResponse.json({ interview });
    }

    if (type === "REMINDER") {
      const reminder = await prisma.followUpReminder.create({
        data: {
          userId: user.id,
          applicationId,
          remindAt: new Date(remindAt),
          message: message || "Follow up on application",
        },
      });
      return NextResponse.json({ reminder });
    }

    return NextResponse.json({ error: "Unknown PATCH type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update record" },
      { status: 500 }
    );
  }
}
