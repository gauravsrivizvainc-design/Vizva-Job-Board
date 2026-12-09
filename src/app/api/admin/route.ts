import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";

function isAdmin(req: NextRequest) {
  return req.cookies.get("ukjr_admin")?.value === "authenticated";
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  try {
    await ensureBootstrapped();
    const [totalJobs, activeJobs, sources, recentJobs, syncLogs] = await Promise.all([
      prisma.jobListing.count(),
      prisma.jobListing.count({ where: { isActive: true } }),
      prisma.jobSource.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { jobs: true } } } }),
      prisma.jobListing.findMany({
        take: 30,
        orderBy: { discoveredAt: "desc" },
        include: { source: true },
      }),
      prisma.syncHistory.findMany({
        take: 15,
        orderBy: { startedAt: "desc" },
        include: { source: true },
      }),
    ]);

    return NextResponse.json({
      stats: { totalJobs, activeJobs, archivedJobs: totalJobs - activeJobs },
      sources,
      recentJobs,
      syncLogs,
    });
  } catch {
    return NextResponse.json({
      stats: { totalJobs: 0, activeJobs: 0, archivedJobs: 0 },
      sources: [],
      recentJobs: [],
      syncLogs: [],
      serverlessNotice: "Running in read-only serverless mode. Connect PostgreSQL DATABASE_URL for persistent admin writes.",
    });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, jobId, isActive, sourceId, isEnabled } = body;

    if (action === "TOGGLE_JOB" && jobId) {
      await prisma.jobListing.update({
        where: { id: jobId },
        data: { isActive: Boolean(isActive) },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "TOGGLE_SOURCE" && sourceId) {
      await prisma.jobSource.update({
        where: { id: sourceId },
        data: { isEnabled: Boolean(isEnabled) },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin action failed" },
      { status: 500 }
    );
  }
}
