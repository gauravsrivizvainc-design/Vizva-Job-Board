"use client";

import React, { useEffect, useState, useCallback } from "react";
import { ShieldAlert, RefreshCw, Power, LogOut, Database, CheckCircle2 } from "lucide-react";

export default function AdminPortalPage() {
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin");
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const json = await res.json();
      setData(json);
      setAuthed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Invalid credentials");
      return;
    }
    loadAdminData();
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl space-y-4 text-xs"
        >
          <div className="flex items-center gap-2 text-indigo-400 font-semibold">
            <ShieldAlert className="h-5 w-5" />
            Vizva Job Board — Admin Control Portal
          </div>
          <h1 className="text-xl font-bold">Administrator Sign In</h1>
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-300">
              {error}
            </div>
          )}
          <div>
            <label className="block text-zinc-400 mb-1">Admin Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            Sign In to Admin Portal
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100 space-y-6">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-xl font-bold">Vizva Admin &amp; Risk Control Portal</h1>
          <p className="text-xs text-zinc-400">
            Manage job visibility, source connectors, sync health, and risk controls
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadAdminData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs hover:bg-zinc-800 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={async () => {
              await fetch("/api/admin/login", { method: "DELETE" });
              setAuthed(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-rose-300 hover:bg-zinc-800 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Admin Sign Out
          </button>
        </div>
      </div>

      {data?.serverlessNotice && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
          {data.serverlessNotice}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 text-xs">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-zinc-400">Total Jobs in DB</div>
          <div className="mt-1 text-2xl font-bold">{data?.stats?.totalJobs ?? 0}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-zinc-400">Active Jobs</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{data?.stats?.activeJobs ?? 0}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="text-zinc-400">Hidden / Archived</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">{data?.stats?.archivedJobs ?? 0}</div>
        </div>
      </div>

      {/* Source Risk Control */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold mb-3">
          <Database className="h-4 w-4 text-indigo-400" />
          Source Connectors &amp; Risk Control
        </h2>
        <div className="grid gap-2 md:grid-cols-3 text-xs">
          {(data?.sources || []).map((src: any) => (
            <div key={src.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 p-3">
              <div>
                <div className="font-semibold">{src.name}</div>
                <div className="text-[11px] text-zinc-500">
                  {src.connectionStatus} · {src._count?.jobs ?? 0} jobs
                </div>
              </div>
              <button
                onClick={async () => {
                  await fetch("/api/admin", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "TOGGLE_SOURCE",
                      sourceId: src.id,
                      isEnabled: !src.isEnabled,
                    }),
                  });
                  loadAdminData();
                }}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  src.isEnabled ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <Power className="inline h-3 w-3 mr-1" />
                {src.isEnabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Job Moderation Table */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <div className="p-4 border-b border-zinc-800 text-sm font-semibold">
          Job Moderation &amp; Visibility Control
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-900 text-zinc-400">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Company</th>
              <th className="p-3">Source</th>
              <th className="p-3">Clearance</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {(data?.recentJobs || []).map((job: any) => (
              <tr key={job.id}>
                <td className="p-3 font-medium">{job.title}</td>
                <td className="p-3 text-zinc-400">{job.company}</td>
                <td className="p-3 text-zinc-400">{job.source?.name}</td>
                <td className="p-3 text-zinc-400">{job.clearanceStatus}</td>
                <td className="p-3">
                  {job.isActive ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active
                    </span>
                  ) : (
                    <span className="text-amber-400">Hidden</span>
                  )}
                </td>
                <td className="p-3">
                  <button
                    onClick={async () => {
                      await fetch("/api/admin", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "TOGGLE_JOB",
                          jobId: job.id,
                          isActive: !job.isActive,
                        }),
                      });
                      loadAdminData();
                    }}
                    className="rounded border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-[11px] hover:bg-zinc-700 cursor-pointer"
                  >
                    {job.isActive ? "Hide Job" : "Restore Job"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
