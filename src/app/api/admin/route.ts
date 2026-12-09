import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";
import { ALL_CONNECTORS } from "@/lib/connectors/registry";
import { greenhouseConnector } from "@/lib/connectors/greenhouse";
import { reedConnector } from "@/lib/connectors/reed";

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
    const [ghJobs, reedJobs] = await Promise.all([
      greenhouseConnector.fetchJobs().catch(() => []),
      reedConnector.fetchJobs().catch(() => []),
    ]);
    const liveRecent = [...reedJobs.slice(0, 15), ...ghJobs.slice(0, 15)].map((j, idx) => ({
      id: j.externalJobId || `live-${idx}`,
      title: j.title,
      company: j.company,
      clearanceStatus: "NOT_MENTIONED",
      isActive: true,
      source: { name: j.externalJobId?.startsWith("reed-") ? "Reed.co.uk" : "Greenhouse" },
    }));
    const liveSources = ALL_CONNECTORS.map((c) => ({
      id: c.key,
      name: c.name,
      connectionStatus: c.connectionStatus,
      isEnabled: c.connectionStatus === "CONNECTED",
      _count: {
        jobs:
          c.key === "greenhouse" ? ghJobs.length : c.key === "reed" ? reedJobs.length : 0,
      },
    }));

    return NextResponse.json({
      stats: {
        totalJobs: ghJobs.length + reedJobs.length,
        activeJobs: ghJobs.length + reedJobs.length,
        archivedJobs: 0,
      },
      sources: liveSources,
      recentJobs: liveRecent,
      syncLogs: [],
      serverlessNotice:
        "Running in read-only serverless mode (showing live API feeds). Connect PostgreSQL DATABASE_URL for persistent admin writes.",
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
