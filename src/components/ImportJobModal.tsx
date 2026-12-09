"use client";

import React, { useState } from "react";
import { X, PlusCircle } from "lucide-react";

interface ImportJobModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

export function ImportJobModal({ open, onClose, onImported }: ImportJobModalProps) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [bulkUrls, setBulkUrls] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("London, UK");
  const [sourceUrl, setSourceUrl] = useState("");
  const [descriptionRaw, setDescriptionRaw] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, company, location, sourceUrl, descriptionRaw }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to import job");
      } else {
        setTitle("");
        setCompany("");
        setSourceUrl("");
        setDescriptionRaw("");
        onImported();
        onClose();
      }
    } catch {
      setError("Network error while importing job");
    } finally {
      setLoading(false);
    }
  }

  async function handleBulkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const urls = bulkUrls
        .split(/\r?\n/)
        .map((u) => u.trim())
        .filter(Boolean);
      const res = await fetch("/api/jobs/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Bulk import failed");
      } else {
        setBulkUrls("");
        onImported();
        onClose();
      }
    } catch {
      setError("Network error during bulk import");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h2 className="text-lg font-bold text-zinc-100">Manual Job URL & JD Import</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 flex rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`flex-1 rounded-md py-1.5 cursor-pointer ${
              mode === "single" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Single Job + JD
          </button>
          <button
            type="button"
            onClick={() => setMode("bulk")}
            className={`flex-1 rounded-md py-1.5 cursor-pointer ${
              mode === "bulk" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Bulk URLs (Paste Many Links)
          </button>
        </div>

        {mode === "bulk" ? (
          <form onSubmit={handleBulkSubmit} className="mt-4 space-y-3 text-sm">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Paste Job URLs (one per line, up to 50) *
              </label>
              <textarea
                required
                rows={8}
                value={bulkUrls}
                onChange={(e) => setBulkUrls(e.target.value)}
                placeholder={"https://www.linkedin.com/jobs/view/...\nhttps://www.reed.co.uk/jobs/...\nhttps://boards.greenhouse.io/..."}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 p-3 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                {loading ? "Analysing & Importing..." : "Bulk Import & Analyse All"}
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Job Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Data Engineer"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Company *</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Monzo"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Location *</label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Original Job URL *</label>
              <input
                required
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Full Job Description *</label>
            <textarea
              required
              rows={6}
              value={descriptionRaw}
              onChange={(e) => setDescriptionRaw(e.target.value)}
              placeholder="Paste the full job description here. UK JobRadar will extract experience, clearance, sponsorship, salary, and skills..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              {loading ? "Analysing & Importing..." : "Import & Analyse JD"}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
