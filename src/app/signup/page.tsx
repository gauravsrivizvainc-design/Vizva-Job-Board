"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ShieldCheck,
  Radio,
  Sparkles,
  CheckCircle2,
  Cpu,
  Globe2,
  Zap,
} from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 0.3], [0, -60]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0.25]);

  // 3D Cursor-Following Perspective
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [12, -12]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const floatX1 = useTransform(smoothX, [-0.5, 0.5], [-35, 35]);
  const floatY1 = useTransform(smoothY, [-0.5, 0.5], [-35, 35]);
  const floatX2 = useTransform(smoothX, [-0.5, 0.5], [45, -45]);
  const floatY2 = useTransform(smoothY, [-0.5, 0.5], [45, -45]);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const { innerWidth, innerHeight } = window;
    mouseX.set(e.clientX / innerWidth - 0.5);
    mouseY.set(e.clientY / innerHeight - 0.5);
  }

  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [headline, setHeadline] = useState("Senior Data Analyst");
  const [location, setLocation] = useState("London, UK");
  const [rightToWorkStatus, setRightToWorkStatus] = useState("UK Citizen");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { name, email, password, headline, location, rightToWorkStatus }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        router.push(mode === "signup" ? "/onboarding" : "/");
      }
    } catch {
      setError("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      style={{ perspective: 1200 }}
      className="relative min-h-screen overflow-x-hidden bg-[#F6F1E7] text-[#1C1B18] selection:bg-[#2E5A44]/20"
    >
      {/* Top Ink-Wash Scroll Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#2E5A44] via-[#8EB1C2] to-[#C85A32]"
        style={{ scaleX: scrollYProgress }}
      />

      {/* Quick Switch to 3D CRT Experience */}
      <a
        href="/crt"
        className="fixed top-4 right-5 z-50 inline-flex items-center gap-1.5 rounded-full border border-[#2E5A44]/30 bg-[#EDE4D3]/90 px-4 py-1.5 text-xs font-bold text-[#2E5A44] shadow-sm backdrop-blur-md hover:bg-[#2E5A44] hover:text-[#F6F1E7] transition-colors"
      >
        📺 Launch 3D CRT Experience
      </a>

      {/* Ghibli Painted Nature + Sumi Ink Handscroll Atmosphere */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[#8EB1C2]/25 blur-[130px]" />
        <div className="absolute top-1/3 right-0 h-[400px] w-[500px] rounded-full bg-[#2E5A44]/15 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-[360px] w-[480px] rounded-full bg-[#C85A32]/10 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        {/* Overall Page 3D Flying Pages (Near & Far in XYZ) */}
        <motion.div
          style={{ x: floatX1, y: floatY1, rotateX, rotateY, transformStyle: "preserve-3d" }}
          animate={{ z: [0, 45, 0], scale: [1, 1.06, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-[4%] top-[14%] hidden w-44 rounded-xl border border-indigo-500/25 bg-zinc-900/55 p-3 shadow-2xl backdrop-blur-md lg:block"
        >
          <div className="h-1.5 w-12 rounded bg-indigo-400/50 mb-2" />
          <div className="h-2 w-28 rounded bg-zinc-200/30 mb-1.5" />
          <div className="h-1.5 w-20 rounded bg-zinc-400/20" />
        </motion.div>

        <motion.div
          style={{ x: floatX2, y: floatY2, rotateX, rotateY, transformStyle: "preserve-3d" }}
          animate={{ z: [-40, 20, -40], scale: [0.85, 0.95, 0.85] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute right-[6%] top-[18%] hidden w-36 rounded-xl border border-emerald-500/20 bg-zinc-900/40 p-2.5 opacity-75 blur-[0.5px] lg:block"
        >
          <div className="text-[9px] font-semibold text-emerald-400">LIVE · REED.CO.UK</div>
          <div className="mt-1 h-1.5 w-24 rounded bg-zinc-300/25" />
        </motion.div>

        <motion.div
          style={{ x: floatX2, y: floatY1, rotateX, rotateY, transformStyle: "preserve-3d" }}
          animate={{ z: [20, -30, 20], scale: [0.95, 0.82, 0.95] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-[7%] bottom-[16%] hidden w-40 rounded-xl border border-sky-500/20 bg-zinc-900/45 p-3 opacity-80 lg:block"
        >
          <div className="text-[9px] font-semibold text-sky-400">SC CLEARANCE</div>
          <div className="mt-1 h-1.5 w-28 rounded bg-zinc-300/20" />
        </motion.div>

        <motion.div
          style={{ x: floatX1, y: floatY2, rotateX, rotateY, transformStyle: "preserve-3d" }}
          animate={{ z: [10, 60, 10], scale: [1, 1.08, 1] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute right-[5%] bottom-[14%] hidden w-48 rounded-xl border border-amber-500/25 bg-zinc-900/60 p-3 shadow-2xl backdrop-blur-md lg:block"
        >
          <div className="text-[9px] font-semibold text-amber-400">CV MATCH · 92%</div>
          <div className="mt-1.5 h-1.5 w-32 rounded bg-zinc-200/30" />
        </motion.div>
      </div>

      {/* Hero Section with 3D Flying Cursor-Following Elements */}
      <motion.section
        style={{ y: heroY, opacity: heroOpacity, rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center"
      >
        {/* Flying 3D Element 1: Floating Match Score Card */}
        <motion.div
          style={{ x: floatX1, y: floatY1, rotateX, rotateY, translateZ: 60 }}
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute left-[8%] top-[24%] hidden rounded-2xl border border-emerald-500/30 bg-zinc-900/70 p-3.5 text-left shadow-2xl shadow-emerald-500/10 backdrop-blur-xl lg:block"
        >
          <div className="text-[10px] uppercase tracking-wider text-emerald-400">CV Match</div>
          <div className="text-xl font-bold text-white">94%</div>
          <div className="text-[11px] text-zinc-400">London · Hybrid</div>
        </motion.div>

        {/* Flying 3D Element 2: Floating Clearance & Sponsorship Pill */}
        <motion.div
          style={{ x: floatX2, y: floatY2, rotateX, rotateY, translateZ: 80 }}
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute right-[8%] bottom-[26%] hidden rounded-2xl border border-indigo-500/30 bg-zinc-900/70 p-3.5 text-left shadow-2xl shadow-indigo-500/10 backdrop-blur-xl lg:block"
        >
          <div className="text-[10px] uppercase tracking-wider text-indigo-400">JD Intelligence</div>
          <div className="text-xs font-semibold text-white">SC Clearance · £65k–£80k</div>
          <div className="text-[11px] text-emerald-400">Sponsorship Verified</div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#2E5A44]/30 bg-[#EDE4D3] px-4 py-1.5 text-xs font-semibold text-[#2E5A44]"
        >
          <span className="h-2 w-2 rounded-full bg-[#C85A32] animate-ping" />
          01 / Vizva Job Board · Sumi Ink &amp; UK Job Radar
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="max-w-4xl bg-gradient-to-b from-[#1C1B18] via-[#2E5A44] to-[#C85A32] bg-clip-text text-5xl font-bold tracking-tight text-transparent sm:text-7xl"
        >
          Discover Faster.
          <br />
          Understand Instantly.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="mt-6 max-w-2xl text-sm leading-relaxed text-[#4A463F] sm:text-base"
        >
          Vizva Job Board aggregates live UK roles from Reed, Greenhouse, and ZipRecruiter, extracts
          clearance, sponsorship, and salary with evidence, and scores every job against your CV.
        </motion.p>

        {/* Magic UI Shimmering CTA */}
        <motion.a
          href="#register"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="group relative mt-10 inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-indigo-400/40 bg-indigo-600/90 px-7 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-indigo-600/30 backdrop-blur-md"
        >
          <span>Enter Vizva Job Board</span>
          <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
        </motion.a>
      </motion.section>

      {/* Bento Intelligence Showcase */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-[#2E5A44]">
            02 / Built for UK Job Seekers
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#1C1B18] sm:text-4xl">
            Every requirement decoded before you click apply
          </h2>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              color: "text-indigo-400",
              title: "Evidence-Backed JD Parsing",
              desc: "Instantly see Experience, SC/DV Clearance, Visa Sponsorship, and Right to Work with exact JD quotes.",
            },
            {
              icon: Radio,
              color: "text-emerald-400",
              title: "Real-Time UK Job Radar",
              desc: "Automatic background sync across Reed.co.uk, Greenhouse, and Lever with duplicate detection.",
            },
            {
              icon: Sparkles,
              color: "text-amber-400",
              title: "CV Match & Tailoring",
              desc: "Transparent 0–100 match scoring, missing ATS keyword detection, and built-in application tracking.",
            },
            {
              icon: Cpu,
              color: "text-sky-400",
              title: "Zero Hallucination Policy",
              desc: "Never invents salaries, clearance, or posting dates. Missing fields are clearly marked.",
            },
            {
              icon: Globe2,
              color: "text-rose-400",
              title: "Direct Employer Redirects",
              desc: "One click takes you straight to the original employer or Reed application page.",
            },
            {
              icon: Zap,
              color: "text-violet-400",
              title: "Instant Onboarding",
              desc: "Create your profile below and land directly inside your personalised command centre.",
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-6 backdrop-blur-sm transition-colors hover:border-zinc-700"
              >
                <Icon className={`mb-3 h-6 w-6 ${item.color}`} />
                <h3 className="text-base font-semibold text-zinc-100">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Glassmorphic Registration Section */}
      <section id="register" className="relative z-10 mx-auto max-w-lg px-6 pb-32 pt-8">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="rounded-3xl border border-zinc-800 bg-zinc-900/75 p-8 shadow-2xl backdrop-blur-xl"
        >
          <div className="mb-4 flex rounded-xl border border-zinc-800 bg-zinc-950/70 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 transition-colors cursor-pointer ${
                mode === "signup" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 transition-colors cursor-pointer ${
                mode === "signin" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Sign In
            </button>
          </div>

          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-indigo-400">
            <CheckCircle2 className="h-4 w-4" />
            {mode === "signup" ? "Create Your Vizva Job Board Account" : "Welcome Back to Vizva Job Board"}
          </div>
          <h2 className="text-2xl font-bold tracking-tight">
            {mode === "signup" ? "Start Discovering UK Jobs" : "Sign In to Your Account"}
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            {mode === "signup"
              ? "Register below and you will be taken straight to your personalised job portal."
              : "Enter your credentials to access your personalised job portal."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-300">
                {error}
              </div>
            )}
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-zinc-400">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-zinc-400">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.co.uk"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-zinc-400">Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
              />
            </div>
            {mode === "signup" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-zinc-400">Target Role</label>
                    <input
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-zinc-400">UK Location</label>
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-zinc-400">Right to Work Status</label>
                  <select
                    value={rightToWorkStatus}
                    onChange={(e) => setRightToWorkStatus(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-zinc-100 transition-colors focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="UK Citizen">UK Citizen</option>
                    <option value="ILR / Settled">ILR / Settled Status</option>
                    <option value="Skilled Worker">Skilled Worker</option>
                    <option value="Needs Sponsorship">Needs Sponsorship</option>
                  </select>
                </div>
              </>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-sky-500 disabled:opacity-50"
            >
              {loading
                ? mode === "signup"
                  ? "Creating Account..."
                  : "Signing In..."
                : mode === "signup"
                ? "Create Account & Enter Job Portal"
                : "Sign In & Enter Job Portal"}
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </form>
        </motion.div>
      </section>

      <footer className="relative z-10 border-t border-zinc-900 py-6 text-center text-xs text-zinc-500">
        Vizva Job Board · Crafted by <span className="font-medium text-zinc-300">Gaurav Srivastava</span>
      </footer>
    </div>
  );
}
