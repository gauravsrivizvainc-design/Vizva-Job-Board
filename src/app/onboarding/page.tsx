"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { UploadCloud, FileText, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [location, setLocation] = useState("London, UK");
  const [rightToWorkStatus, setRightToWorkStatus] = useState("UK Citizen");
  const [clearanceHeld, setClearanceHeld] = useState("None");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file && !rawText.trim()) {
      setError("Please upload a PDF/DOCX resume or paste your CV text.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (rawText.trim()) formData.append("rawText", rawText);
      formData.append("location", location);
      formData.append("rightToWorkStatus", rightToWorkStatus);
      formData.append("clearanceHeld", clearanceHeld);

      const res = await fetch("/api/cv", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to parse resume");
      } else {
        router.push("/");
      }
    } catch {
      setError("Network error while uploading resume.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-6 py-16 text-zinc-100">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/2 h-[480px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-[130px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-xl rounded-3xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          Step 2 of 2 — Upload Your Resume for AI Job Matching
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Personalise Your UK Job Feed</h1>
        <p className="mt-1 text-xs text-zinc-400">
          Upload your CV (PDF, DOCX, or TXT) or paste it below. Vizva Job Board will extract your
          skills &amp; experience and rank every live UK job by match score.
        </p>

        <form onSubmit={handleUpload} className="mt-6 space-y-4 text-xs">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-300">
              {error}
            </div>
          )}

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 p-6 text-center transition-colors hover:border-indigo-500/60">
            <UploadCloud className="mb-2 h-8 w-8 text-indigo-400" />
            <span className="font-semibold text-zinc-200">
              {file ? file.name : "Click to upload PDF, DOCX, or TXT resume"}
            </span>
            <span className="mt-1 text-[11px] text-zinc-500">
              Parsed securely — never fabricated
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-zinc-400">
              <FileText className="h-3.5 w-3.5" />
              Or paste your resume text
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your CV summary, skills (e.g. Python, SQL, AWS, React), and years of experience..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-zinc-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-zinc-400">UK Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-zinc-400">Right to Work</label>
              <select
                value={rightToWorkStatus}
                onChange={(e) => setRightToWorkStatus(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="UK Citizen">UK Citizen</option>
                <option value="ILR / Settled">ILR / Settled</option>
                <option value="Skilled Worker">Skilled Worker</option>
                <option value="Needs Sponsorship">Needs Sponsorship</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-zinc-400">Clearance</label>
              <select
                value={clearanceHeld}
                onChange={(e) => setClearanceHeld(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="None">None</option>
                <option value="BPSS">BPSS</option>
                <option value="SC">SC Clearance</option>
                <option value="DV">DV Clearance</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-sky-500 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Analysing Resume..." : "Analyse Resume & Match Jobs"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="cursor-pointer rounded-xl border border-zinc-800 px-4 py-3 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            >
              Skip for now
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
