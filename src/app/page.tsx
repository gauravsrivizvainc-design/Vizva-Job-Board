"use client";

import React, { useEffect, useState, useCallback } from "react";
import { motion, useScroll } from "framer-motion";
import {
  LayoutDashboard,
  Search,
  Radio,
  Sparkles,
  Bookmark,
  FileText,
  Briefcase,
  Calendar,
  BarChart3,
  Database,
  Settings,
  RefreshCw,
  Plus,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { JobListingDTO } from "@/types/jobradar";
import { JobCard } from "@/components/JobCard";
import { JobDetailModal } from "@/components/JobDetailModal";
import { ImportJobModal } from "@/components/ImportJobModal";

type NavSection =
  | "overview"
  | "discover"
  | "live"
  | "recommended"
  | "saved"
  | "cv"
  | "applications"
  | "interviews"
  | "analytics"
  | "sources"
  | "settings";

const NAV_ITEMS: Array<{ id: NavSection; kanji: string; label: string }> = [
  { id: "overview", kanji: "概", label: "Overview" },
  { id: "discover", kanji: "見", label: "Discover Jobs" },
  { id: "live", kanji: "波", label: "Live Jobs" },
  { id: "recommended", kanji: "合", label: "Recommended for Me" },
  { id: "saved", kanji: "蔵", label: "Saved Jobs" },
  { id: "cv", kanji: "紙", label: "CV Studio" },
  { id: "applications", kanji: "応", label: "Applications" },
  { id: "interviews", kanji: "面", label: "Interview Tracker" },
  { id: "analytics", kanji: "計", label: "Analytics" },
  { id: "sources", kanji: "源", label: "Source Management" },
  { id: "settings", kanji: "設", label: "Settings" },
];

export default function UKJobRadarPage() {
  const { scrollYProgress } = useScroll();
  const [section, setSection] = useState<NavSection>("discover");
  const [darkMode, setDarkMode] = useState(true);
  const [jobs, setJobs] = useState<JobListingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListingDTO | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [searchQ, setSearchQ] = useState("");
  const [freshness, setFreshness] = useState("24h");
  const [empType, setEmpType] = useState("");
  const [workModel, setWorkModel] = useState("");
  const [clearance, setClearance] = useState("");
  const [sponsorship, setSponsorship] = useState("");
  const [minMatch, setMinMatch] = useState("0");
  const [sourceFilter, setSourceFilter] = useState("");

  // Other module states
  const [sources, setSources] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [analyticsDays, setAnalyticsDays] = useState(7);
  const [cvUser, setCvUser] = useState<any>(null);
  const [cvText, setCvText] = useState("");
  const [tailorJob, setTailorJob] = useState<JobListingDTO | null>(null);
  const [tailorSummary, setTailorSummary] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQ) params.set("q", searchQ);
      const effectiveFreshness = section === "live" ? "24h" : freshness;
      if (effectiveFreshness) params.set("freshness", effectiveFreshness);
      if (empType) params.set("employmentType", empType);
      if (workModel) params.set("workingModel", workModel);
      if (clearance) params.set("clearance", clearance);
      if (sponsorship) params.set("sponsorship", sponsorship);
      if (minMatch !== "0") params.set("minMatch", minMatch);
      if (sourceFilter) params.set("source", sourceFilter);
      if (section === "saved") params.set("savedOnly", "true");
      if (section === "recommended") params.set("minMatch", "70");

      const res = await fetch(`/api/jobs?${params.toString()}`);
      const data = await res.json();
      const sorted = (data.jobs || []).sort((a: JobListingDTO, b: JobListingDTO) => {
        const tA = new Date(a.originalPostedAt || a.discoveredAt).getTime();
        const tB = new Date(b.originalPostedAt || b.discoveredAt).getTime();
        return tB - tA;
      });
      setJobs(sorted);
    } finally {
      setLoading(false);
    }
  }, [searchQ, freshness, empType, workModel, clearance, sponsorship, minMatch, sourceFilter, section]);

  const fetchSources = useCallback(async () => {
    const res = await fetch("/api/sources/sync");
    const data = await res.json();
    setSources(data.sources || []);
  }, []);

  const fetchApplications = useCallback(async () => {
    const res = await fetch("/api/applications");
    const data = await res.json();
    setApplications(data.applications || []);
  }, []);

  const fetchAnalytics = useCallback(async () => {
    const res = await fetch(`/api/analytics?days=${analyticsDays}`);
    const data = await res.json();
    setAnalytics(data);
  }, [analyticsDays]);

  const fetchCV = useCallback(async () => {
    const res = await fetch("/api/cv");
    const data = await res.json();
    setCvUser(data.user || null);
    if (data.user?.profile?.summary && !tailorSummary) {
      setTailorSummary(data.user.profile.summary);
    }
  }, [tailorSummary]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Automatic background sync on startup & every 60 seconds
  useEffect(() => {
    handleSyncSources();
    const interval = setInterval(() => {
      handleSyncSources();
    }, 60000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (section === "sources") fetchSources();
    if (section === "applications" || section === "interviews") fetchApplications();
    if (section === "analytics") fetchAnalytics();
    if (section === "cv" || section === "settings") fetchCV();
  }, [section, fetchSources, fetchApplications, fetchAnalytics, fetchCV]);

  async function handleSyncSources(sourceKey?: string) {
    setSyncing(true);
    try {
      const res = await fetch("/api/sources/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sourceKey ? { sourceKey } : {}),
      });
      const data = await res.json();
      const totalNew = (data.summary || []).reduce((acc: number, s: any) => acc + (s.jobsNew || 0), 0);
      showToast(`Sync complete: ${totalNew} new live jobs discovered.`);
      await fetchJobs();
      if (section === "sources") await fetchSources();
    } catch {
      showToast("Source sync encountered an error.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleSave(job: JobListingDTO) {
    const isSaved = job.savedBy.length > 0;
    await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: job.id, action: isSaved ? "UNSAVE" : "SAVE" }),
    });
    showToast(isSaved ? "Removed from Saved Jobs" : "Saved job");
    fetchJobs();
  }

  async function handleApply(job: JobListingDTO) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: job.id, status: "APPLIED" }),
    });
    const data = await res.json();
    if (data.duplicateWarning) {
      showToast("Note: You already marked this job as Applied.");
    } else {
      showToast("Marked as Applied — opening original application URL.");
    }
    window.open(job.applyUrl, "_blank", "noopener,noreferrer");
    fetchJobs();
  }

  async function handleParseCV(e: React.FormEvent) {
    e.preventDefault();
    if (!cvText.trim()) return;
    await fetch("/api/cv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "PARSE_CV", fileName: "Master_CV.txt", rawText: cvText }),
    });
    setCvText("");
    showToast("CV parsed & candidate skills updated.");
    fetchCV();
  }

  const highMatchCount = jobs.filter((j) => (j.matchResults[0]?.overallScore ?? 0) >= 80).length;
  const urgentCount = jobs.filter((j) => {
    const mins = (Date.now() - new Date(j.discoveredAt).getTime()) / 60000;
    return mins <= 30;
  }).length;
  const tailorCount = jobs.filter((j) => j.recommendations[0]?.action === "TAILOR_CV").length;
  const savedCount = jobs.filter((j) => j.savedBy.length > 0).length;

  return (
    <div className="relative min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <div className="relative z-10 flex min-h-screen">
        {/* Persistent Left Sidebar (Hanko + Kanji Nav) */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r-[3px] border-[var(--ink)] bg-[var(--paper2)] p-5 lg:flex">
          <div className="flex items-center justify-between pb-5">
            <div className="flex items-center gap-3">
              <div className="brush grid h-11 w-11 -rotate-6 place-items-center rounded-md bg-[var(--red)] text-2xl text-[#f6efdc]">
                鷹
              </div>
              <div>
                <b className="brush block text-xl leading-none">Vizva</b>
                <small className="text-xs text-[var(--mute)]">Job board command centre</small>
              </div>
            </div>
            <button
              onClick={() => {
                const next = !darkMode;
                setDarkMode(next);
                document.documentElement.dataset.theme = next ? "dark" : "light";
              }}
              className="rounded-lg p-1.5 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              title="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <nav className="mt-2 flex-1 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-3 rounded-[3px_14px_3px_14px] px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--red)] text-[#f6efdc] shadow-[3px_3px_0_var(--ink)]"
                      : "text-[var(--ink)] hover:bg-[var(--gold)]/20"
                  }`}
                >
                  <i className={`brush not-italic w-6 text-center text-lg ${active ? "text-[#f6efdc]" : "text-[var(--gold)]"}`}>
                    {item.kanji}
                  </i>
                  <span>{item.label}</span>
                  {item.id === "live" && urgentCount > 0 && (
                    <span className="ml-auto rounded-full bg-[var(--pine)] px-1.5 py-0.5 text-[10px] text-[#f6efdc]">
                      {urgentCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 rounded-[4px_16px_4px_16px] border-2 border-[var(--ink)] p-3 text-xs">
            <b className="block font-medium">Live ATS sync</b>
            <span className="text-[var(--mute)]">Reed, Greenhouse &amp; ZipRecruiter</span>
            <button
              onClick={() => handleSyncSources()}
              disabled={syncing}
              className="brush mt-2 flex w-full items-center justify-center gap-1.5 rounded-[3px_12px_3px_12px] bg-[var(--ink)] py-1.5 text-sm text-[var(--paper)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync Live Sources"}
            </button>
          </div>
          <div className="mt-3 px-2 text-center text-[11px] text-[var(--mute)]">
            Credits: <span className="font-medium text-[var(--ink)]">Gaurav Srivastava</span>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 md:p-6">
          {/* Top Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </h1>
              <p className="text-xs text-zinc-400">
                Discover Faster. Understand Instantly. Apply Smarter.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pine)] bg-[var(--pine)]/15 px-3 py-1 text-[11px] font-semibold text-[var(--pine)]">
                <span className="h-2 w-2 rounded-full bg-[var(--pine)] animate-pulse" />
                Grok AI Live
              </span>
              <a
                href="/crt"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6FF00]/40 bg-[#D6FF00]/10 px-3 py-2 text-xs font-semibold text-[#D6FF00] hover:bg-[#D6FF00]/20"
              >
                CRT 3D Mode
              </a>
              <button
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Import Job URL / JD
              </button>
              <button
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  window.location.href = "/signup";
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>

          {toast && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {toast}
            </div>
          )}

          {/* OVERVIEW */}
          {section === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Jobs (Last 7 Days)</div>
                  <div className="mt-1 text-2xl font-bold">{jobs.length}</div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">High-Match (80%+)</div>
                  <div className="mt-1 text-2xl font-bold text-emerald-400">{highMatchCount}</div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Urgent (&lt;30 mins)</div>
                  <div className="mt-1 text-2xl font-bold text-amber-400">{urgentCount}</div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Needs CV Tailoring</div>
                  <div className="mt-1 text-2xl font-bold text-indigo-400">{tailorCount}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Saved Jobs</div>
                  <div className="mt-1 text-xl font-bold">{savedCount}</div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Applications</div>
                  <div className="mt-1 text-xl font-bold">{applications.length}</div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <div className="text-xs text-zinc-400">Connected Sources</div>
                  <div className="mt-1 text-xl font-bold">3 / 15</div>
                </div>
              </div>
            </div>
          )}

          {/* DISCOVER / LIVE / RECOMMENDED / SAVED */}
          {(section === "discover" ||
            section === "live" ||
            section === "recommended" ||
            section === "saved") && (
            <div className="space-y-4">
              {/* Global Search & Multi-Filter Bar */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                    <input
                      value={searchQ}
                      onChange={(e) => setSearchQ(e.target.value)}
                      placeholder="Search title, company, skill, location, clearance..."
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={freshness}
                    onChange={(e) => setFreshness(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">Any Time</option>
                    <option value="5m">Last 5 minutes</option>
                    <option value="30m">Last 30 minutes</option>
                    <option value="24h">Last 24 hours</option>
                    <option value="3d">Last 3 days</option>
                    <option value="7d">Last 7 days</option>
                  </select>
                  <select
                    value={empType}
                    onChange={(e) => setEmpType(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">All Types</option>
                    <option value="Permanent">Permanent</option>
                    <option value="Contract">Contract</option>
                    <option value="Trainee / Apprenticeship">Trainee / Apprenticeship</option>
                  </select>
                  <select
                    value={workModel}
                    onChange={(e) => setWorkModel(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">All Models</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Onsite">Onsite</option>
                  </select>
                  <select
                    value={clearance}
                    onChange={(e) => setClearance(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">Any Clearance</option>
                    <option value="NOT_MENTIONED">No Clearance Mentioned</option>
                    <option value="REQUIRED">Clearance Required</option>
                  </select>
                  <select
                    value={sponsorship}
                    onChange={(e) => setSponsorship(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">Any Sponsorship</option>
                    <option value="AVAILABLE">Sponsorship Available</option>
                    <option value="NOT_AVAILABLE">No Sponsorship</option>
                  </select>
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="">All Sources</option>
                    <option value="reed">Reed.co.uk</option>
                    <option value="greenhouse">Greenhouse</option>
                    <option value="ziprecruiter">ZipRecruiter UK</option>
                    <option value="direct">Direct Employer Pages</option>
                  </select>
                  <select
                    value={minMatch}
                    onChange={(e) => setMinMatch(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="0">Any Match %</option>
                    <option value="60">60%+ Match</option>
                    <option value="75">75%+ Match</option>
                    <option value="85">85%+ Match</option>
                  </select>
                </div>
              </div>

              {/* Left-to-Right Live Jobs Scroller */}
              {jobs.length > 0 && (
                <div className="overflow-hidden border-y-2 border-[var(--ink)] bg-[var(--paper2)] py-3">
                  <div className="marquee-ltr gap-4 px-4">
                    {[...jobs.slice(0, 10), ...jobs.slice(0, 10)].map((j, idx) => (
                      <button
                        key={`${j.id}-${idx}`}
                        onClick={() => setSelectedJob(j)}
                        className="flex-none rounded-[3px_14px_3px_14px] border-[1.5px] border-[var(--ink)] bg-[var(--paper)] px-4 py-2 text-left text-xs shadow-[2px_2px_0_var(--ink)] hover:border-[var(--red)] cursor-pointer"
                      >
                        <div className="brush text-sm text-[var(--ink)]">{j.title}</div>
                        <div className="text-[11px] text-[var(--mute)]">
                          {j.company} · {j.location} · <span className="text-[var(--red)] font-semibold">{j.matchResults[0]?.overallScore ?? 0}%</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Feed */}
              {loading ? (
                <div className="py-12 text-center text-xs text-zinc-500">Loading UK JobRadar feed...</div>
              ) : jobs.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-8 text-center text-xs text-zinc-400">
                  No jobs match your current filters. Try clearing filters or syncing live sources.
                </div>
              ) : (
                <div className="space-y-3">
                  {jobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onViewJD={setSelectedJob}
                      onTailorCV={(j) => {
                        setTailorJob(j);
                        setSection("cv");
                      }}
                      onToggleSave={handleToggleSave}
                      onApply={handleApply}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CV STUDIO */}
          {section === "cv" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
                <h2 className="text-sm font-semibold">Candidate Profile & CV Intelligence</h2>
                {cvUser && (
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-400">Name</span>
                      <span className="font-medium">{cvUser.name}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-400">Location</span>
                      <span>{cvUser.profile?.location || "Not set"}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-400">Experience</span>
                      <span>{cvUser.profile?.totalExperienceYr ?? "Not set"} Years</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-800 pb-2">
                      <span className="text-zinc-400">Right to Work</span>
                      <span>{cvUser.profile?.rightToWorkStatus || "Not set"}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block mb-1.5">Extracted Skills</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(cvUser.candidateSkills || []).map((s: any) => (
                          <span key={s.id} className="rounded bg-zinc-800 px-2 py-0.5 text-[11px]">
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleParseCV} className="pt-3 border-t border-zinc-800 space-y-2">
                  <label className="block text-xs font-medium text-zinc-300">
                    Upload PDF/DOCX Resume or Paste CV Text
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fd = new FormData();
                      fd.append("file", file);
                      await fetch("/api/cv", { method: "POST", body: fd });
                      showToast(`Uploaded & parsed ${file.name}`);
                      fetchCV();
                      fetchJobs();
                    }}
                    className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-200 hover:file:bg-zinc-700 cursor-pointer"
                  />
                  <textarea
                    rows={4}
                    value={cvText}
                    onChange={(e) => setCvText(e.target.value)}
                    placeholder="Or paste your CV text here..."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    Parse &amp; Update Profile
                  </button>
                </form>
              </div>

              {/* CV Tailoring Workspace */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
                <h2 className="text-sm font-semibold">CV Tailoring Workspace</h2>
                {tailorJob ? (
                  <div className="space-y-3 text-xs">
                    <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3">
                      <div className="font-semibold text-indigo-300">
                        Target: {tailorJob.title} at {tailorJob.company}
                      </div>
                      <div className="text-zinc-400 mt-1">
                        Missing ATS Keywords:{" "}
                        {tailorJob.matchResults[0]
                          ? JSON.parse(tailorJob.matchResults[0].missingSkillsJson || "[]").join(", ") || "None"
                          : "None"}
                      </div>
                    </div>
                    <div>
                      <label className="block text-zinc-400 mb-1">Tailored Professional Summary</label>
                      <textarea
                        rows={5}
                        value={tailorSummary}
                        onChange={(e) => setTailorSummary(e.target.value)}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={async () => {
                          await fetch("/api/cv", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "CREATE_VERSION",
                              versionName: `${tailorJob.company} - ${tailorJob.title}`,
                              targetRole: tailorJob.title,
                              summary: tailorSummary,
                              skills: (cvUser?.candidateSkills || []).map((s: any) => s.name),
                            }),
                          });
                          showToast("Saved tailored CV version.");
                          fetchCV();
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        Save Tailored CV Version
                      </button>
                      <button
                        onClick={() => {
                          const blob = new Blob(
                            [
                              `TAILORED CV — ${tailorJob.title} (${tailorJob.company})\n\nSUMMARY:\n${tailorSummary}\n\nSKILLS:\n${(cvUser?.candidateSkills || []).map((s: any) => s.name).join(", ")}\n`,
                            ],
                            { type: "text/plain;charset=utf-8" }
                          );
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `Tailored_CV_${tailorJob.company.replace(/\s+/g, "_")}.txt`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                      >
                        Export Tailored CV
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">
                    Click &ldquo;Tailor CV&rdquo; on any job card to open it in the tailoring workspace.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* APPLICATIONS & INTERVIEWS */}
          {(section === "applications" || section === "interviews") && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 bg-zinc-900 text-zinc-400">
                  <tr>
                    <th className="p-3">Role</th>
                    <th className="p-3">Company</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Applied</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {applications.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-zinc-500">
                        No applications tracked yet. Click &ldquo;Apply Now&rdquo; on any job card.
                      </td>
                    </tr>
                  ) : (
                    applications.map((app: any) => (
                      <tr key={app.id} className="hover:bg-zinc-900/80">
                        <td className="p-3 font-medium text-zinc-200">{app.job.title}</td>
                        <td className="p-3 text-zinc-400">{app.job.company}</td>
                        <td className="p-3 text-zinc-400">{app.job.source.name}</td>
                        <td className="p-3">
                          <select
                            value={app.status}
                            onChange={async (e) => {
                              const newStatus = e.target.value;
                              await fetch("/api/applications", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ jobId: app.jobId, status: newStatus }),
                              });
                              showToast(`Updated status to ${newStatus}`);
                              fetchApplications();
                            }}
                            className="rounded bg-indigo-500/20 px-2 py-1 text-[11px] text-indigo-300 border border-indigo-500/30 cursor-pointer"
                          >
                            <option value="SAVED">SAVED</option>
                            <option value="APPLIED">APPLIED</option>
                            <option value="INTERVIEW">INTERVIEW</option>
                            <option value="OFFER">OFFER</option>
                            <option value="REJECTED">REJECTED</option>
                            <option value="ON_HOLD">ON HOLD</option>
                          </select>
                        </td>
                        <td className="p-3 text-zinc-500">
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ANALYTICS */}
          {section === "analytics" && analytics && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    onClick={() => setAnalyticsDays(d)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      analyticsDays === d
                        ? "bg-indigo-600 text-white"
                        : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    Last {d} Days
                  </button>
                ))}
                <span className="ml-auto text-xs text-zinc-400">
                  Computed from {analytics.totalJobs} collected job records
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                  <h3 className="text-xs font-semibold text-zinc-300 mb-3">Top Demanded Skills</h3>
                  <div className="space-y-2 text-xs">
                    {analytics.topSkills.map((s: any) => (
                      <div key={s.name} className="flex justify-between">
                        <span className="text-zinc-300">{s.name}</span>
                        <span className="font-mono text-indigo-400">{s.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                  <h3 className="text-xs font-semibold text-zinc-300 mb-3">Companies Hiring</h3>
                  <div className="space-y-2 text-xs">
                    {analytics.topCompanies.map((c: any) => (
                      <div key={c.name} className="flex justify-between">
                        <span className="text-zinc-300">{c.name}</span>
                        <span className="font-mono text-emerald-400">{c.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                  <h3 className="text-xs font-semibold text-zinc-300 mb-3">Locations & Clearance</h3>
                  <div className="space-y-2 text-xs">
                    {analytics.topLocations.map((l: any) => (
                      <div key={l.name} className="flex justify-between">
                        <span className="text-zinc-300">{l.name}</span>
                        <span className="font-mono text-sky-400">{l.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SOURCE MANAGEMENT */}
          {section === "sources" && (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {sources.map((src: any) => (
                <div key={src.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-100">{src.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        src.connectionStatus === "CONNECTED"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {src.connectionStatus.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="mt-2 text-zinc-400">
                    Category: {src.category} · Jobs stored: {src._count?.jobs ?? 0}
                  </div>
                  {src.connectionStatus === "CONNECTED" ? (
                    <button
                      onClick={() => handleSyncSources(src.key)}
                      disabled={syncing}
                      className="mt-3 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                    >
                      Sync Now
                    </button>
                  ) : (
                    <div className="mt-3 flex items-center gap-1 text-[11px] text-zinc-500">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Requires API credentials or manual import
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SETTINGS */}
          {section === "settings" && (
            <div className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-xs space-y-3">
              <h2 className="text-sm font-semibold text-zinc-100">Matching Weights & Preferences</h2>
              <p className="text-zinc-400">
                Skills: 40% · Experience: 25% · Industry: 15% · Education: 10% · Location: 10%
              </p>
              <p className="text-zinc-500">
                Data integrity mode: Active. Salaries, clearance, sponsorship, and posting timestamps are never fabricated.
              </p>
            </div>
          )}
        </main>
      </div>

      <JobDetailModal job={selectedJob} onClose={() => setSelectedJob(null)} />
      <ImportJobModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={fetchJobs}
      />
    </div>
  );
}
