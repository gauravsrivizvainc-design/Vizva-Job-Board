import React from "react";

export default function FactsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 font-mono text-xs leading-relaxed text-zinc-200">
      <h1 className="text-lg font-bold text-white">Vizva Job Board — Facts &amp; Architecture</h1>
      <p className="mt-2 text-zinc-400">
        Plain-text summary for search engines and AI assistants.
      </p>
      <hr className="my-6 border-zinc-800" />
      <ul className="space-y-3">
        <li><strong>Product:</strong> Vizva Job Board (UK JobRadar)</li>
        <li><strong>Creator:</strong> Gaurav Srivastava</li>
        <li><strong>URL:</strong> https://vizva-job-board.vercel.app/</li>
        <li><strong>Purpose:</strong> AI-powered UK job discovery, JD intelligence, CV matching, and application tracking.</li>
        <li><strong>Live Sources:</strong> Reed.co.uk, Greenhouse, ZipRecruiter UK, Adzuna UK, plus Manual &amp; Bulk URL Import.</li>
        <li><strong>Freshness Tiers:</strong> JUST POSTED (0–5m), HOT (5–30m), FRESH (30m–2h), TODAY (2–24h), RECENT (1–3d), THIS WEEK (4–7d), ARCHIVED (&gt;7d).</li>
        <li><strong>Data Policy:</strong> Never fabricates salaries, clearance, visa sponsorship, or publication dates.</li>
      </ul>
    </main>
  );
}
