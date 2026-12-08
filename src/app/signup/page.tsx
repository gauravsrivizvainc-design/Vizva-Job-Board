"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowRight, ShieldCheck, Radio, Sparkles, CheckCircle2 } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [headline, setHeadline] = useState("Senior Data Analyst");
  const [location, setLocation] = useState("London, UK");
  const [rightToWorkStatus, setRightToWorkStatus] = useState("UK Citizen");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("opacity-100", "translate-y-0");
            entry.target.classList.remove("opacity-0", "translate-y-8");
          }
        });
      },
      { threshold: 0.15 }
    );

    document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, headline, location, rightToWorkStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
      } else {
        router.push("/");
      }
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 selection:bg-indigo-500/30">
      {/* Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-zinc-900">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Hero Section */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 mb-6">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          Live UK Job Intelligence Platform
        </div>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent">
          Discover Faster. Understand Instantly. Apply Smarter.
        </h1>
        <p className="mt-5 max-w-xl text-sm sm:text-base text-zinc-400">
          Vizva Job Board aggregates live roles from Reed, Greenhouse, and Lever, extracts
          clearance, sponsorship, and salary with evidence, and scores every job against your CV.
        </p>
        <a
          href="#register"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/25"
        >
          Scroll to Register
          <ArrowDown className="h-4 w-4 animate-bounce" />
        </a>
      </section>

      {/* Motion Scroll Feature 1 */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <div
          data-reveal
          className="opacity-0 translate-y-8 transition-all duration-700 ease-out grid gap-6 md:grid-cols-3"
        >
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <ShieldCheck className="h-6 w-6 text-indigo-400 mb-3" />
            <h3 className="text-base font-semibold">Evidence-Backed JD Parsing</h3>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              Instantly see Experience, SC/DV Clearance, Visa Sponsorship, and Right to Work
              requirements without reading 1,000-word job descriptions.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <Radio className="h-6 w-6 text-emerald-400 mb-3" />
            <h3 className="text-base font-semibold">Real-Time UK Job Radar</h3>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              Automatic background sync across Reed.co.uk, Greenhouse, and Lever with duplicate
              detection and freshness badges.
            </p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <Sparkles className="h-6 w-6 text-amber-400 mb-3" />
            <h3 className="text-base font-semibold">CV Match & Tailoring</h3>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              Transparent 0–100 match scoring, missing ATS keyword detection, and a built-in
              application tracker.
            </p>
          </div>
        </div>
      </section>

      {/* Registration Section */}
      <section id="register" className="mx-auto max-w-lg px-6 pb-28 pt-10">
        <div
          data-reveal
          className="opacity-0 translate-y-8 transition-all duration-700 ease-out rounded-2xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-400 mb-2">
            <CheckCircle2 className="h-4 w-4" />
            Step 1 of 1 — Create Your Vizva Job Board Account
          </div>
          <h2 className="text-2xl font-bold">Start Discovering UK Jobs</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Register below and you will be taken straight to your personalised job portal.
          </p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4 text-xs">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-rose-300">
                {error}
              </div>
            )}
            <div>
              <label className="block text-zinc-400 mb-1">Full Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.co.uk"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-400 mb-1">Target Role</label>
                <input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">UK Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Right to Work Status</label>
              <select
                value={rightToWorkStatus}
                onChange={(e) => setRightToWorkStatus(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="UK Citizen">UK Citizen</option>
                <option value="ILR / Settled">ILR / Settled Status</option>
                <option value="Skilled Worker">Skilled Worker</option>
                <option value="Needs Sponsorship">Needs Sponsorship</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {loading ? "Creating Account..." : "Create Account & Enter Job Portal"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
