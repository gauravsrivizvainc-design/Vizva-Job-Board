"use client";

import React, { useState } from "react";
import { X, ExternalLink, ShieldCheck, Sparkles } from "lucide-react";
import { JobListingDTO } from "@/types/jobradar";

interface JobDetailModalProps {
  job: JobListingDTO | null;
  onClose: () => void;
}

export function JobDetailModal({ job, onClose }: JobDetailModalProps) {
  const [grokLoading, setGrokLoading] = useState(false);
  const [grokData, setGrokData] = useState<{
    summary: string;
    keyRequirements: string[];
    clearanceNote: string;
    sponsorshipNote: string;
    tailoringTips: string[];
  } | null>(null);
  const [grokError, setGrokError] = useState<string | null>(null);

  if (!job) return null;
  const match = job.matchResults[0];
  const matchingSkills: string[] = match ? JSON.parse(match.matchingSkillsJson || "[]") : [];
  const missingSkills: string[] = match ? JSON.parse(match.missingSkillsJson || "[]") : [];

  async function runGrok() {
    if (!job) return;
    setGrokLoading(true);
    setGrokError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: job.title,
          company: job.company,
          description: job.descriptionRaw,
          candidateSkills: matchingSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) setGrokError(data.error || "Grok AI unavailable");
      else setGrokData(data.analysis);
    } catch {
      setGrokError("Network error calling Grok AI");
    } finally {
      setGrokLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-zinc-100">{job.title}</h2>
            <p className="text-sm text-zinc-400">
              {job.company} · {job.location} · {job.source.name} ({job.dataOrigin})
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* CV Match Breakdown */}
        {match && (
          <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-200">
                CV Match Breakdown — {match.overallScore}/100 ({match.eligibilityStatus.replace(/_/g, " ")})
              </h3>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2 text-center text-xs">
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-zinc-500">Skills</div>
                <div className="font-bold text-zinc-100">{match.skillsScore}%</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-zinc-500">Experience</div>
                <div className="font-bold text-zinc-100">{match.experienceScore}%</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-zinc-500">Industry</div>
                <div className="font-bold text-zinc-100">{match.industryScore}%</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-zinc-500">Education</div>
                <div className="font-bold text-zinc-100">{match.educationScore}%</div>
              </div>
              <div className="rounded-lg bg-zinc-950 p-2">
                <div className="text-zinc-500">Location</div>
                <div className="font-bold text-zinc-100">{match.locationScore}%</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <div>
                <span className="text-emerald-400 font-medium">Matching: </span>
                <span className="text-zinc-300">{matchingSkills.join(", ") || "None"}</span>
              </div>
              <div>
                <span className="text-amber-400 font-medium">Missing / Gaps: </span>
                <span className="text-zinc-300">{missingSkills.join(", ") || "None"}</span>
              </div>
            </div>
          </div>
        )}

        {/* Evidence-Backed Extracted Requirements */}
        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-200">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            Extracted JD Intelligence (Evidence-Backed)
          </h3>
          <div className="mt-2 space-y-2">
            {job.requirements.map((req) => (
              <div
                key={req.id}
                className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-200">
                    [{req.category}] {req.extractedVal}
                  </span>
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                    {req.status} · {Math.round(req.confidence * 100)}% conf
                  </span>
                </div>
                <p className="mt-1 text-zinc-400 italic">&ldquo;{req.evidenceText}&rdquo;</p>
              </div>
            ))}
          </div>
        </div>

        {/* Grok AI Deep-Learning Analysis */}
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <Sparkles className="h-4 w-4" />
              Grok AI Deep-Learning JD Analysis
            </span>
            <button
              onClick={runGrok}
              disabled={grokLoading}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
            >
              {grokLoading ? "Analysing..." : "Analyze with Grok AI"}
            </button>
          </div>
          {grokError && <p className="mt-2 text-xs text-rose-400">{grokError}</p>}
          {grokData && (
            <div className="mt-3 space-y-2 text-xs text-zinc-300">
              <p>{grokData.summary}</p>
              <p><strong>Clearance:</strong> {grokData.clearanceNote}</p>
              <p><strong>Sponsorship:</strong> {grokData.sponsorshipNote}</p>
              {grokData.tailoringTips?.length > 0 && (
                <ul className="list-disc pl-4 text-zinc-400">
                  {grokData.tailoringTips.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Original JD */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-zinc-200">Original Job Description</h3>
          <div className="mt-2 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-xs leading-relaxed text-zinc-300">
            {job.descriptionRaw}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-zinc-800 pt-4">
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            Open Original Application URL
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
