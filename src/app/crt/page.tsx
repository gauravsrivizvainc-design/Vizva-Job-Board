"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Volume2, VolumeX, Power, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { CrtTvCanvas } from "@/components/CrtTvCanvas";
import { LimeCursor } from "@/components/LimeCursor";
import { crtSound } from "@/lib/audio/crt-sound";
import { STANDARD_CATEGORIES } from "@/lib/intelligence/categories";
import { JobListingDTO } from "@/types/jobradar";

export default function CrtExperiencePage() {
  const [jobs, setJobs] = useState<JobListingDTO[]>([]);
  const [channelIdx, setChannelIdx] = useState(0);
  const [jobIdx, setJobIdx] = useState(0);
  const [powerOn, setPowerOn] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [knockTrigger, setKnockTrigger] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });

  const activeCategory = STANDARD_CATEGORIES[channelIdx];

  useEffect(() => {
    fetch("/api/jobs")
      .then((r) => r.json())
      .then((d) => setJobs(d.jobs || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - doc.clientHeight);
      setScrollProgress(Math.min(1, window.scrollY / total));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const currentJob = jobs[jobIdx % Math.max(1, jobs.length)];

  return (
    <div
      onPointerMove={(e) => {
        setCursorPos({
          x: (e.clientX / window.innerWidth) * 100,
          y: (e.clientY / window.innerHeight) * 100,
        });
      }}
      className="relative min-h-[360vh] bg-[#050505] text-[#F5F5F0] selection:bg-[#D6FF00] selection:text-black"
    >
      {/* Hover Color Tracing Spotlight */}
      <div
        className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
        style={{
          background: `radial-gradient(480px circle at ${cursorPos.x}% ${cursorPos.y}%, rgba(214, 255, 0, 0.14), transparent 70%)`,
        }}
      />
      <LimeCursor />
      <CrtTvCanvas
        powerOn={powerOn}
        channelIndex={channelIdx}
        knockTrigger={knockTrigger}
        scrollProgress={scrollProgress}
      />

      {/* Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-black tracking-widest text-[#D6FF00]">VIZVA // CRT</span>
          <span className="rounded-full border border-[#D6FF00]/30 bg-[#D6FF00]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#D6FF00]">
            CH {String(channelIdx + 1).padStart(2, "0")} · {activeCategory.name.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const next = !soundOn;
              crtSound.enabled = next;
              setSoundOn(next);
              if (next) crtSound.playClick();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs text-zinc-300 hover:border-[#D6FF00]/50 cursor-pointer"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[#D6FF00]" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundOn ? "Sound On" : "Sound Off"}
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D6FF00] px-4 py-1.5 text-xs font-bold text-black hover:bg-[#A8D900]"
          >
            Open Full Job Portal
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Bottom Interactive CRT Controls */}
      <div className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-zinc-800 bg-[#111111]/90 px-4 py-2.5 backdrop-blur-xl shadow-2xl">
        <button
          onClick={() => {
            crtSound.playClick();
            setJobIdx((p) => (p - 1 + Math.max(1, jobs.length)) % Math.max(1, jobs.length));
          }}
          className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs hover:border-[#D6FF00] cursor-pointer"
          title="Previous Job"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          onClick={() => {
            crtSound.playChannelTune();
            setChannelIdx((c) => (c + 1) % STANDARD_CATEGORIES.length);
          }}
          className="rounded-lg bg-[#FF713D] px-3 py-1.5 text-xs font-bold text-black hover:opacity-90 cursor-pointer"
        >
          Tune Dial ({activeCategory.name})
        </button>

        <button
          onClick={() => {
            crtSound.playClick();
            setJobIdx((p) => (p + 1) % Math.max(1, jobs.length));
          }}
          className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs hover:border-[#D6FF00] cursor-pointer"
          title="Next Job"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          onClick={() => {
            crtSound.playKnock();
            setKnockTrigger((k) => k + 1);
          }}
          className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:border-[#D6FF00] cursor-pointer"
        >
          Knock
        </button>

        <button
          onClick={() => {
            const next = !powerOn;
            crtSound.playPower(next);
            setPowerOn(next);
          }}
          className={`rounded-lg px-2.5 py-1.5 text-xs cursor-pointer ${
            powerOn ? "bg-[#D6FF00] text-black" : "bg-zinc-800 text-zinc-400"
          }`}
          title="Power"
        >
          <Power className="h-4 w-4" />
        </button>
      </div>

      {/* Chapter 1: Job Cloud & Active CRT Readout */}
      <section className="relative z-20 flex min-h-screen flex-col justify-between px-8 pt-24 pb-24">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D6FF00]">
            Chapter 01 · The Job Universe
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">
            VIZVA JOB INTELLIGENCE
          </h1>
          <p className="mt-3 text-xs text-[#969696]">
            {jobs.length > 0
              ? `Live feed tuned: ${jobs.length} UK roles loaded from backend.`
              : "Connecting to live UK job sources..."}
          </p>
        </div>

        {/* Realistic Sketchfab 3D OLD TV Centerpiece */}
        <div className="mx-auto my-6 w-full max-w-2xl overflow-hidden rounded-3xl border border-[#D6FF00]/30 bg-black/60 shadow-2xl shadow-[#D6FF00]/10 backdrop-blur-md">
          <iframe
            title="OLD TV"
            className="h-[340px] w-full sm:h-[420px]"
            allow="autoplay; fullscreen; xr-spatial-tracking"
            src="https://sketchfab.com/models/c38556dc6a7a457c98008ff699e2b002/embed?autostart=1&transparent=1&ui_infos=0&ui_controls=0&ui_watermark=0"
          />
        </div>

        {currentJob && (
          <div className="ml-auto max-w-sm rounded-2xl border border-[#D6FF00]/40 bg-[#111111]/85 p-4 backdrop-blur-md">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#D6FF00]">
              On Air · {currentJob.source?.name}
            </div>
            <div className="mt-1 text-base font-bold">{currentJob.title}</div>
            <div className="text-xs text-zinc-400">
              {currentJob.company} · {currentJob.location}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-[#D6FF00] font-semibold">
                {currentJob.salaryRaw || "Salary Not Disclosed"}
              </span>
              <a
                href={currentJob.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-zinc-200 hover:text-[#D6FF00]"
              >
                Apply Now →
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Chapter 4: 4x4 Job Wall */}
      <section className="relative z-20 mx-auto max-w-6xl px-6 py-24">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D6FF00]">
          Chapter 04 · The Job Wall
        </p>
        <h2 className="mt-2 text-3xl font-black">16 Live UK Opportunities</h2>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {jobs.slice(0, 16).map((job) => (
            <a
              key={job.id}
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-zinc-800 bg-[#111111]/90 p-4 transition-all hover:border-[#D6FF00] hover:-translate-y-1"
            >
              <div className="text-[10px] font-semibold text-[#D6FF00]">{job.source?.name}</div>
              <div className="mt-1 text-sm font-bold line-clamp-1">{job.title}</div>
              <div className="text-xs text-zinc-400 line-clamp-1">{job.company}</div>
              <div className="mt-2 text-[11px] text-zinc-500">{job.location}</div>
            </a>
          ))}
        </div>
      </section>

      {/* Chapter 5 & 6: Editorial Poster + Channel Guide */}
      <section className="relative z-20 mx-auto max-w-5xl px-6 py-28 text-center">
        <h2 className="text-4xl font-black tracking-tight sm:text-6xl text-[#D6FF00]">
          YOUR NEXT OPPORTUNITY IS OUT THERE.
        </h2>
        <p className="mt-4 text-sm text-[#969696]">
          Thousands of UK opportunities. One intelligent discovery experience.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-[#D6FF00] px-6 py-3 text-sm font-bold text-black hover:bg-[#A8D900]"
          >
            Explore Full Job Portal
          </Link>
          <Link
            href="/signup"
            className="rounded-full border border-zinc-700 px-6 py-3 text-sm font-semibold text-white hover:border-[#D6FF00]"
          >
            Create Account / Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
