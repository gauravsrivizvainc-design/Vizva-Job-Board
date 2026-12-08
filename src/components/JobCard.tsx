"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Bookmark,
  ExternalLink,
  FileText,
  ShieldAlert,
  Sparkles,
  Clock,
  MapPin,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { JobListingDTO } from "@/types/jobradar";

interface JobCardProps {
  job: JobListingDTO;
  onViewJD: (job: JobListingDTO) => void;
  onTailorCV: (job: JobListingDTO) => void;
  onToggleSave: (job: JobListingDTO) => void;
  onApply: (job: JobListingDTO) => void;
}

function getFreshnessBadge(dateStr: string | null) {
  if (!dateStr) return null;
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins <= 5) return { label: "JUST POSTED", style: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse" };
  if (mins <= 30) return { label: "HOT", style: "bg-amber-500/20 text-amber-300 border-amber-500/40" };
  if (mins <= 120) return { label: "FRESH", style: "bg-sky-500/20 text-sky-300 border-sky-500/40" };
  if (mins <= 1440) return { label: "TODAY", style: "bg-zinc-800 text-zinc-300 border-zinc-700" };
  if (mins <= 4320) return { label: "RECENT", style: "bg-zinc-800 text-zinc-400 border-zinc-700" };
  return { label: "THIS WEEK", style: "bg-zinc-900 text-zinc-500 border-zinc-800" };
}

function formatTimeAgo(dateStr: string | null): string {
  if (!dateStr) return "Posting time unavailable";
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function JobCard({ job, onViewJD, onTailorCV, onToggleSave, onApply }: JobCardProps) {
  const match = job.matchResults[0];
  const rec = job.recommendations[0];
  const isSaved = job.savedBy.length > 0;
  const appStatus = job.applications[0]?.status;
  const freshness = getFreshnessBadge(job.originalPostedAt || job.discoveredAt);

  const expLabel =
    job.experienceMin !== null && job.experienceMax !== null
      ? `${job.experienceMin}–${job.experienceMax} Years`
      : job.experienceMin !== null
      ? `${job.experienceMin}+ Years`
      : "Not Mentioned";

  const clearanceLabel =
    job.clearanceStatus === "REQUIRED" && job.clearanceType
      ? `${job.clearanceType} Required`
      : job.clearanceStatus === "PREFERRED" && job.clearanceType
      ? `${job.clearanceType} Preferred`
      : "Not Mentioned";

  const sponsorshipLabel =
    job.sponsorshipStatus === "AVAILABLE"
      ? "Available"
      : job.sponsorshipStatus === "NOT_AVAILABLE"
      ? "Not Available"
      : "Not Confirmed";

  const rtwLabel =
    job.rightToWorkStatus === "REQUIRED" ? "UK Eligibility Required" : "Not Mentioned";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, scale: 1.004 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="group relative rounded-xl border border-zinc-800/80 bg-zinc-900/65 p-4 backdrop-blur-md transition-colors hover:border-indigo-500/40 hover:bg-zinc-900/90 hover:shadow-xl hover:shadow-indigo-950/20"
    >
      {/* Top Row: Title, Company, Origin, Match Score */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-zinc-100 truncate">{job.title}</h3>
            {freshness && (
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${freshness.style}`}>
                {freshness.label === "JUST POSTED" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                {freshness.label}
              </span>
            )}
            <span className="rounded border border-zinc-700/80 bg-zinc-800/80 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
              {job.dataOrigin} · {job.source.name}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span className="font-medium text-zinc-200">{job.company}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5 text-zinc-500" />
              {job.employmentType || "Not Mentioned"}
              {job.ir35Status && job.ir35Status !== "Not Mentioned" ? ` (${job.ir35Status})` : ""}
              {job.workingModel && job.workingModel !== "Not Mentioned" ? ` · ${job.workingModel}` : ""}
            </span>
            <span className="font-medium text-emerald-400">
              {job.salaryRaw || "Salary Not Disclosed"}
            </span>
          </div>
        </div>

        {/* CV Match Badge */}
        {match && (
          <div className="flex flex-col items-end">
            <div
              className={`rounded-lg border px-2.5 py-1 text-center ${
                match.overallScore >= 80
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : match.overallScore >= 60
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  : "border-zinc-700 bg-zinc-800 text-zinc-300"
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-80">CV Match</div>
              <div className="text-lg font-bold leading-tight">{match.overallScore}%</div>
            </div>
          </div>
        )}
      </div>

      {/* Intelligence Tags Grid */}
      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-2.5 text-xs sm:grid-cols-4">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Experience</span>
          <span className="font-semibold text-zinc-200">{expLabel}</span>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Clearance</span>
          {job.clearanceStatus === "REQUIRED" ? (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              {clearanceLabel}
            </span>
          ) : (
            <span className="text-zinc-300">{clearanceLabel}</span>
          )}
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Visa Sponsorship</span>
          <span
            className={
              job.sponsorshipStatus === "AVAILABLE"
                ? "font-medium text-emerald-400"
                : job.sponsorshipStatus === "NOT_AVAILABLE"
                ? "text-rose-400"
                : "text-zinc-400"
            }
          >
            {sponsorshipLabel}
          </span>
        </div>
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">Right to Work</span>
          <span className="text-zinc-300">{rtwLabel}</span>
        </div>
      </div>

      {/* Skills */}
      {job.skills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {job.skills.slice(0, 7).map((skill) => (
            <span
              key={skill.id}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                skill.isMandatory
                  ? "bg-zinc-800 text-zinc-200 border border-zinc-700"
                  : "bg-zinc-900 text-zinc-400 border border-zinc-800"
              }`}
            >
              {skill.name}
            </span>
          ))}
        </div>
      )}

      {/* Recommendation + Timestamps + Actions */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3">
        <div className="flex flex-col gap-1 text-xs">
          {rec && (
            <div className="inline-flex items-center gap-1.5 font-medium text-indigo-300">
              {rec.action === "APPLY_EXISTING_CV" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : rec.action === "REVIEW_ELIGIBILITY" || rec.action === "NOT_RECOMMENDED" ? (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              )}
              <span>{rec.action.replace(/_/g, " ")}</span>
              <span className="text-zinc-500 font-normal hidden md:inline">— {rec.reason}</span>
            </div>
          )}
          <div className="flex items-center gap-3 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Posted: {formatTimeAgo(job.originalPostedAt)}
            </span>
            <span>·</span>
            <span>Discovered: {formatTimeAgo(job.discoveredAt)}</span>
            {appStatus && (
              <>
                <span>·</span>
                <span className="font-semibold text-sky-400">Status: {appStatus}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onApply(job)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            Apply Now
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onViewJD(job)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            View JD
          </button>
          <button
            onClick={() => onTailorCV(job)}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Tailor CV
          </button>
          <button
            onClick={() => onToggleSave(job)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              isSaved
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {isSaved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
