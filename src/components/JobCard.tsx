"use client";

import React from "react";
import { JobListingDTO } from "@/types/jobradar";

interface JobCardProps {
  job: JobListingDTO;
  onViewJD: (job: JobListingDTO) => void;
  onTailorCV: (job: JobListingDTO) => void;
  onToggleSave: (job: JobListingDTO) => void;
  onApply: (job: JobListingDTO) => void;
}

function formatTimeAgo(dateStr: string | null): string {
  if (!dateStr) return "Posting time unavailable";
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 1) return "Today";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export function JobCard({ job, onViewJD, onTailorCV, onToggleSave, onApply }: JobCardProps) {
  const match = job.matchResults[0];
  const score = match?.overallScore ?? 0;
  const isSaved = job.savedBy.length > 0;
  const appStatus = job.applications[0]?.status;
  const evidence = job.requirements?.[0]?.evidenceText;

  const clearanceLabel =
    job.clearanceStatus === "REQUIRED" && job.clearanceType
      ? `${job.clearanceType} clearance`
      : job.clearanceStatus === "PREFERRED" && job.clearanceType
      ? `${job.clearanceType} preferred`
      : "No clearance stated";

  const sponsorshipLabel =
    job.sponsorshipStatus === "AVAILABLE"
      ? "Sponsorship verified"
      : job.sponsorshipStatus === "NOT_AVAILABLE"
      ? "No sponsorship offered"
      : "Not stated";

  return (
    <article className="grid grid-cols-[76px_1fr_auto] max-[820px]:grid-cols-[64px_1fr] gap-4 py-5 border-b-[1.5px] border-[var(--ink)] items-start">
      {/* Conic-gradient Match Ring */}
      <div
        className="w-[68px] h-[68px] rounded-full grid place-items-center"
        style={{
          background: `conic-gradient(var(--red) ${score}%, var(--paper2) 0)`,
        }}
        title={`CV Match: ${score}%`}
      >
        <b className="brush w-[54px] h-[54px] rounded-full bg-[var(--paper)] grid place-items-center text-xl">
          {score}
        </b>
      </div>

      {/* Main Job Info */}
      <div className="min-w-0">
        <h3 className="brush text-2xl leading-tight text-[var(--ink)]">{job.title}</h3>
        <p className="mt-1 text-sm text-[var(--mute)]">
          {job.company} · {job.location} · {job.source.name} · {formatTimeAgo(job.originalPostedAt || job.discoveredAt)}
        </p>

        {/* Tags */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="text-xs border-[1.5px] border-[var(--ink)] px-2.5 py-0.5 rounded-full">
            {job.employmentType || "Not stated"}
          </span>
          <span className="text-xs border-[1.5px] border-[var(--ink)] px-2.5 py-0.5 rounded-full">
            {job.workingModel || "Not stated"}
          </span>
          <span
            className={`text-xs border-[1.5px] px-2.5 py-0.5 rounded-full ${
              job.salaryRaw
                ? "border-[var(--pine)] text-[var(--pine)]"
                : "border-dashed border-[var(--ink)] text-[var(--mute)]"
            }`}
          >
            {job.salaryRaw || "Salary not stated"}
          </span>
          <span
            className={`text-xs border-[1.5px] px-2.5 py-0.5 rounded-full ${
              job.clearanceStatus === "REQUIRED"
                ? "border-[var(--ink)]"
                : "border-dashed border-[var(--ink)] text-[var(--mute)]"
            }`}
          >
            {clearanceLabel}
          </span>
          <span
            className={`text-xs border-[1.5px] px-2.5 py-0.5 rounded-full ${
              job.sponsorshipStatus === "AVAILABLE"
                ? "border-[var(--pine)] text-[var(--pine)]"
                : "border-dashed border-[var(--ink)] text-[var(--mute)]"
            }`}
          >
            {sponsorshipLabel}
          </span>
        </div>

        {/* Evidence Quote */}
        {evidence && (
          <q className="block mt-2 text-xs text-[var(--mute)] border-l-[3px] border-[var(--gold)] pl-3 not-italic">
            {evidence}
          </q>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-1.5 max-[820px]:col-span-2 max-[820px]:flex-row max-[820px]:flex-wrap">
        <button
          onClick={() => onApply(job)}
          className="brush text-sm px-4 py-1.5 bg-[var(--red)] text-[#f6efdc] cursor-pointer rounded-[3px_16px_4px_18px/16px_4px_16px_3px] shadow-[2px_3px_0_rgba(0,0,0,0.2)]"
        >
          {appStatus === "APPLIED" ? "Applied ✓" : "Apply Now ↗"}
        </button>
        <button
          onClick={() => onToggleSave(job)}
          className={`brush text-sm px-4 py-1.5 cursor-pointer rounded-[3px_16px_4px_18px/16px_4px_16px_3px] ${
            isSaved
              ? "bg-[var(--pine)] text-[#f6efdc]"
              : "border-2 border-[var(--ink)] text-[var(--ink)]"
          }`}
        >
          {isSaved ? "Saved" : "Save"}
        </button>
        <button
          onClick={() => onViewJD(job)}
          className="brush text-sm px-4 py-1.5 border-2 border-[var(--ink)] text-[var(--ink)] cursor-pointer rounded-[3px_16px_4px_18px/16px_4px_16px_3px]"
        >
          View JD
        </button>
        <button
          onClick={() => onTailorCV(job)}
          className="brush text-sm px-4 py-1.5 border-2 border-[var(--ink)] text-[var(--ink)] cursor-pointer rounded-[3px_16px_4px_18px/16px_4px_16px_3px]"
        >
          Tailor CV
        </button>
      </div>
    </article>
  );
}
