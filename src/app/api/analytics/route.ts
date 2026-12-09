import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureBootstrapped } from "@/lib/bootstrap";

export async function GET(req: NextRequest) {
  try {
    await ensureBootstrapped();
    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get("days") || "7", 10);
    const since = new Date(Date.now() - days * 24 * 3600 * 1000);

    const jobs = await prisma.jobListing.findMany({
      where: { discoveredAt: { gte: since } },
      include: { skills: true },
    });

    const skillCounts: Record<string, number> = {};
    const companyCounts: Record<string, number> = {};
    const locationCounts: Record<string, number> = {};
    const empTypeCounts: Record<string, number> = {};
    const clearanceCounts: Record<string, number> = {};
    const sponsorshipCounts: Record<string, number> = {};

    for (const j of jobs) {
      companyCounts[j.company] = (companyCounts[j.company] || 0) + 1;
      const loc = j.location.split(",")[0].trim();
      locationCounts[loc] = (locationCounts[loc] || 0) + 1;
      const emp = j.employmentType || "Not Mentioned";
      empTypeCounts[emp] = (empTypeCounts[emp] || 0) + 1;
      clearanceCounts[j.clearanceStatus] = (clearanceCounts[j.clearanceStatus] || 0) + 1;
      sponsorshipCounts[j.sponsorshipStatus] = (sponsorshipCounts[j.sponsorshipStatus] || 0) + 1;
      for (const s of j.skills) {
        skillCounts[s.name] = (skillCounts[s.name] || 0) + 1;
      }
    }

    const toSortedArray = (map: Record<string, number>) =>
      Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));

    return NextResponse.json({
      totalJobs: jobs.length,
      days,
      topSkills: toSortedArray(skillCounts),
      topCompanies: toSortedArray(companyCounts),
      topLocations: toSortedArray(locationCounts),
      employmentDistribution: toSortedArray(empTypeCounts),
      clearanceDistribution: toSortedArray(clearanceCounts),
      sponsorshipDistribution: toSortedArray(sponsorshipCounts),
    });
  } catch {
    return NextResponse.json({
      totalJobs: 0,
      days: 7,
      topSkills: [],
      topCompanies: [],
      topLocations: [],
      employmentDistribution: [],
      clearanceDistribution: [],
      sponsorshipDistribution: [],
    });
  }
}
