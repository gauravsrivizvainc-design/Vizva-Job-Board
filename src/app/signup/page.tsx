"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { JapaneseExtras } from "@/components/JapaneseExtras";

export default function SignUpPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [headline, setHeadline] = useState("Senior Data Analyst");
  const [location, setLocation] = useState("London, UK");
  const [rightToWorkStatus, setRightToWorkStatus] = useState("UK Citizen");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ink signature pad state
  const [inked, setInked] = useState(0);
  const [sealed, setSealed] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const [loaderCount, setLoaderCount] = useState(0);
  const [loaderOpen, setLoaderOpen] = useState(false);
  const [rotText, setRotText] = useState("UK job radar");
  const [ringOffset, setRingOffset] = useState(1);
  const [sectionIcon, setSectionIcon] = useState("門");
  const sigRef = useRef<HTMLCanvasElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<HTMLCanvasElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const sunRef = useRef<SVGSVGElement | null>(null);
  const cloudsRef = useRef<SVGSVGElement | null>(null);
  const hsRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const brushSecRef = useRef<HTMLElement | null>(null);
  const bpathRef = useRef<SVGPathElement | null>(null);
  const brushRef = useRef<SVGGElement | null>(null);

  // Red-roller loader + rotating greeting
  useEffect(() => {
    const ds = ["UK job radar", "CV match scorer", "keyword finder", "JD evidence reader", "very patient ninja host"];
    let di = 0;
    const rotId = setInterval(() => {
      di = (di + 1) % ds.length;
      setRotText(ds[di]);
    }, 2000);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLoaderDone(true);
      return () => clearInterval(rotId);
    }

    const t0 = performance.now();
    let raf = 0;
    const tk = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setLoaderCount(Math.round(k * k * (3 - 2 * k) * 100));
      if (k < 1) {
        raf = requestAnimationFrame(tk);
      } else {
        setLoaderOpen(true);
        setTimeout(() => setLoaderDone(true), 1200);
      }
    };
    raf = requestAnimationFrame(tk);

    return () => {
      clearInterval(rotId);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Scroll parallax + horizontal handscroll
  useEffect(() => {
    const ICONS = ["門", "波", "証", "筆", "笑", "印"];
    const frame = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = Math.max(1, document.body.scrollHeight - vh);
      const prog = Math.min(1, y / max);
      setRingOffset(1 - prog);
      setSectionIcon(ICONS[Math.min(ICONS.length - 1, Math.floor(prog * ICONS.length))]);
      if (barRef.current) barRef.current.style.transform = `scaleX(${prog})`;
      if (sunRef.current) sunRef.current.style.transform = `translateY(${y * 0.28}px) rotate(${y * 0.04}deg)`;
      if (cloudsRef.current) cloudsRef.current.style.transform = `translateX(${-y * 0.12}px)`;

      if (window.innerWidth > 800 && hsRef.current && trackRef.current) {
        const r = hsRef.current.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hsRef.current.offsetHeight - vh)));
        const dist = Math.max(0, trackRef.current.scrollWidth - window.innerWidth + 64);
        trackRef.current.style.transform = `translateX(${-p * dist}px)`;
      } else if (trackRef.current) {
        trackRef.current.style.transform = "";
      }

      // Scroll-painted bamboo brush stroke
      if (brushSecRef.current && bpathRef.current && brushRef.current) {
        const br = brushSecRef.current.getBoundingClientRect();
        const q = Math.max(0, Math.min(1, (vh - br.top) / (vh * 0.9)));
        const blen = bpathRef.current.getTotalLength();
        const p0 = bpathRef.current.getPointAtLength(q * blen);
        bpathRef.current.style.strokeDashoffset = String(1 - q);
        brushRef.current.setAttribute("transform", `translate(${p0.x} ${p0.y})`);
      }
    };

    const onScroll = () => requestAnimationFrame(frame);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", frame);
    frame();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", frame);
    };
  }, []);

  // Ink cursor trail (desktop only)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover:hover)").matches) return;
    const tc = trailRef.current;
    if (!tc) return;
    const tg = tc.getContext("2d");
    if (!tg) return;

    const rs = () => {
      tc.width = window.innerWidth;
      tc.height = window.innerHeight;
    };
    rs();
    window.addEventListener("resize", rs);

    let dots: Array<{ x: number; y: number; r: number; a: number }> = [];
    const onMove = (e: PointerEvent) => {
      dots.push({ x: e.clientX, y: e.clientY, r: 5 + Math.random() * 3, a: 0.7 });
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const loop = () => {
      tg.clearRect(0, 0, tc.width, tc.height);
      const ink = getComputedStyle(document.documentElement).getPropertyValue("--red") || "#a8342a";
      dots = dots.filter((d) => d.a > 0.02);
      dots.forEach((d) => {
        tg.globalAlpha = d.a;
        tg.fillStyle = ink;
        tg.beginPath();
        tg.arc(d.x, d.y, d.r, 0, 6.283);
        tg.fill();
        d.a *= 0.93;
        d.r *= 0.985;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", rs);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  // Signature pad
  useEffect(() => {
    const cv = sigRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      const r = cv.getBoundingClientRect();
      cv.width = r.width * dpr;
      cv.height = r.height * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    let down = false;
    let lx = 0;
    let ly = 0;
    let lt = 0;
    let lw = 9;

    const pt = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };

    const onDown = (e: PointerEvent) => {
      if (sealed) return;
      down = true;
      cv.setPointerCapture(e.pointerId);
      const p = pt(e);
      lx = p[0];
      ly = p[1];
      lt = e.timeStamp;
      padRef.current?.classList.add("on");
    };

    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const p = pt(e);
      const dist = Math.hypot(p[0] - lx, p[1] - ly);
      if (dist < 1) return;
      const sp = dist / Math.max(1, e.timeStamp - lt);
      const w = Math.max(2.2, Math.min(17, 16 - sp * 7));
      lw += (w - lw) * 0.22;
      g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink") || "#1c1916";
      g.globalAlpha = 0.9;
      const n = Math.ceil(dist / 1.2);
      for (let i = 1; i <= n; i++) {
        g.beginPath();
        g.arc(
          lx + ((p[0] - lx) * i) / n + (Math.random() - 0.5) * 0.6,
          ly + ((p[1] - ly) * i) / n + (Math.random() - 0.5) * 0.6,
          lw / 2,
          0,
          6.283
        );
        g.fill();
      }
      lx = p[0];
      ly = p[1];
      lt = e.timeStamp;
      setInked((prev) => prev + dist);
    };

    const onUp = () => {
      down = false;
    };

    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onUp);
    return () => {
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onUp);
    };
  }, [sealed]);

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
        const targetUrl = mode === "signup" ? "/onboarding" : "/";
        if (sigRef.current && inked > 0) {
          try {
            sessionStorage.setItem("vizva_sig", sigRef.current.toDataURL("image/png"));
          } catch {}
        }
        const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const r = document.getElementById("roll");
        if (rm || !r) {
          router.push(targetUrl);
          return;
        }
        document.documentElement.style.overflow = "hidden";
        r.classList.add("go");
        setTimeout(() => r.classList.add("tie"), 1200);
        setTimeout(() => r.classList.add("out"), 2000);
        setTimeout(() => {
          document.documentElement.style.overflow = "";
          router.push(targetUrl);
        }, 2600);
      }
    } catch {
      setError("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--paper)] text-[var(--ink)]">
      {/* Top Progress Brush Bar */}
      <div
        ref={barRef}
        className="fixed left-0 top-0 z-30 h-[5px] w-full origin-left bg-[var(--red)] rounded-r"
        style={{ transform: "scaleX(0)" }}
      />
      <canvas ref={trailRef} className="pointer-events-none fixed inset-0 z-25" />
      <JapaneseExtras />

      {/* Progress Ring with Per-Section Kanji */}
      <div id="ring" aria-hidden="true" className="fixed top-4 right-5 z-30 h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
          <circle cx="32" cy="32" r="28" fill="none" stroke="var(--gold)" strokeOpacity="0.3" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            stroke="var(--red)"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={ringOffset}
          />
        </svg>
        <div className="brush absolute inset-0 grid place-items-center text-2xl text-[var(--red)]">
          {sectionIcon}
        </div>
      </div>

      {/* Red-Roller Loader */}
      {!loaderDone && (
        <div id="ld" className={loaderOpen ? "open" : ""}>
          <div className="half l"><i className="rod" /></div>
          <div className="half r"><i className="rod" /></div>
          <div id="cnt">{loaderCount}</div>
          <div id="lt">ink, paper and a little patience.</div>
        </div>
      )}
      <div id="roll" aria-hidden="true">
        <div className="half l"><i className="rod" /></div>
        <div className="half r"><i className="rod" /></div>
        <div className="cord"><span>入</span></div>
        <p className="going">Entering the board…</p>
      </div>

      {/* Hero */}
      <header className="relative min-h-screen grid content-center px-[8vw] pl-[16vw] pt-[12vh] pb-[8vh] overflow-hidden">
        <svg
          ref={sunRef}
          className="absolute right-[7vw] top-[5vh] w-[min(34vw,380px)] aspect-square"
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <defs>
            <filter id="rough">
              <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="14" />
            </filter>
          </defs>
          <circle cx="100" cy="100" r="78" fill="var(--red)" filter="url(#rough)" opacity=".92" />
          <circle
            cx="100"
            cy="100"
            r="60"
            fill="none"
            stroke="var(--paper)"
            strokeWidth="3"
            filter="url(#rough)"
            opacity=".35"
          />
        </svg>

        <svg className="pointer-events-none absolute left-0 bottom-0 h-[36vh] w-full" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 120L120 46L150 30L172 20L196 34L230 52L400 120Z" fill="var(--ink)" opacity=".09" />
          <path d="M150 30L172 20L196 34L182 38L172 31L162 40Z" fill="var(--paper)" opacity=".7" />
        </svg>

        <svg
          ref={cloudsRef}
          className="absolute left-0 right-0 bottom-0 h-[28vh] opacity-55"
          viewBox="0 0 1200 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round">
            <path d="M0 140c40-50 90-50 120 0 30-60 100-60 130 0 35-45 85-45 115 0 30-55 95-55 125 0 40-50 95-50 125 0 30-55 95-55 125 0 35-45 85-45 115 0 30-55 95-55 125 0" />
            <path d="M0 180c50-40 90-40 130 0 40-45 100-45 140 0 40-35 90-35 130 0 35-45 100-45 140 0 40-40 100-40 140 0 35-45 100-45 140 0" />
          </g>
        </svg>

        <div
          className="brush absolute left-[5vw] top-[14vh] text-xl text-[var(--gold)] tracking-[0.2em]"
          style={{ writingMode: "vertical-rl" }}
          aria-hidden="true"
        >
          探す・理解する・応募する
        </div>

        <p className="mb-3 text-sm text-[var(--mute)]">
          Hellooo! This is Vizva Job Board, a <b className="font-medium text-[var(--red)]">{rotText}</b>
        </p>

        <h1 className="brush text-[clamp(3rem,9vw,7.5rem)] max-w-[11ch] leading-[1.05]">
          Discover faster.
          <span className="wipe block text-[var(--red)]">Understand instantly.</span>
        </h1>
        <p className="mt-6 mb-8 max-w-[46ch] text-[var(--mute)]">
          Vizva Job Board gathers live UK roles from Reed, Greenhouse and ZipRecruiter, shows
          clearance, sponsorship and salary with the exact line from the job description, and
          scores every role against your CV.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href="#sign"
            className="brush text-lg text-[#f6efdc] bg-[var(--red)] px-8 py-3 rounded-[3px_18px_4px_22px/20px_4px_18px_3px] shadow-[3px_4px_0_rgba(0,0,0,0.18)]"
          >
            Sign with ink
          </a>
          <a
            href="#features"
            className="brush text-lg text-[var(--red)] px-7 py-2.5 border-[2.5px] border-[var(--red)] rounded-[55%_45%_52%_48%/48%_56%_44%_52%]"
          >
            See how it works
          </a>
          <a
            href="/crt"
            className="brush text-lg text-[var(--ink)] px-6 py-2.5 border-2 border-[var(--ink)] rounded-[4px_14px_4px_14px]"
          >
            CRT 3D Mode
          </a>
        </div>

        <div className="hidden md:block absolute left-[9vw] bottom-[14vh] text-xs bg-[var(--paper2)] border-[1.5px] border-[var(--ink)] px-4 py-2.5 rounded-[4px_12px_4px_12px] shadow-[3px_3px_0_var(--ink)]">
          <b className="brush block text-2xl text-[var(--pine)]">94%</b>
          CV match · London, hybrid
        </div>
        <div className="hidden md:block absolute right-[9vw] bottom-[24vh] text-xs bg-[var(--paper2)] border-[1.5px] border-[var(--ink)] px-4 py-2.5 rounded-[4px_12px_4px_12px] shadow-[3px_3px_0_var(--ink)]">
          SC clearance · £65k–£80k
          <b className="brush block text-base text-[var(--pine)]">Sponsorship verified</b>
        </div>
      </header>

      {/* Sources Marquee */}
      <div className="overflow-hidden border-y-2 border-[var(--ink)] py-3.5 bg-[var(--paper2)]">
        <div className="brush flex gap-14 w-max text-2xl animate-[spin_28s_linear_infinite] [animation-name:none]">
          <span>Reed</span><span>Greenhouse</span><span>ZipRecruiter</span><span>Adzuna UK</span>
          <span>Reed</span><span>Greenhouse</span><span>ZipRecruiter</span><span>Adzuna UK</span>
        </div>
      </div>

      {/* Sideways Handscroll Features */}
      <section ref={hsRef} id="features" className="relative md:h-[340vh] py-12 md:py-0">
        <div className="md:sticky md:top-0 md:h-screen overflow-hidden flex flex-col justify-center">
          <h2 className="brush text-[clamp(2rem,5vw,4rem)] px-[8vw] max-w-[20ch] mb-10">
            Every requirement decoded before you click apply
          </h2>
          <div
            ref={trackRef}
            className="flex flex-col md:flex-row px-[8vw] border-y-[3px] border-[var(--ink)]"
          >
            {[
              ["証", "Evidence-backed JD parsing", "See experience, SC/DV clearance, visa sponsorship and right to work, each with the exact quote from the job description."],
              ["波", "Real-time UK job radar", "Background sync across Reed, Greenhouse and ZipRecruiter, with duplicate detection so you never read the same role twice."],
              ["合", "CV match and tailoring", "A clear 0–100 match score, the ATS keywords your CV is missing, and application tracking in one place."],
              ["真", "Zero hallucination", "Salaries, clearance and posting dates are never invented. Missing fields are marked as missing."],
              ["直", "Direct employer links", "One click takes you to the original employer or Reed application page."],
              ["速", "Instant onboarding", "Sign with your brush and land inside your personal command centre."],
            ].map(([kanji, title, desc], i) => (
              <article
                key={title}
                className={`flex-none md:w-[min(30vw,380px)] p-8 border-b md:border-b-0 md:border-r-[1.5px] border-[var(--ink)] ${
                  i % 2 === 1 ? "bg-[var(--paper2)]" : ""
                }`}
              >
                <i className="brush not-italic block text-5xl text-[var(--red)] mb-4">{kanji}</i>
                <h3 className="brush text-2xl mb-2">{title}</h3>
                <p className="text-sm text-[var(--mute)]">{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Scroll-Painted Bamboo Brush Stroke */}
      <section ref={brushSecRef} className="relative mx-auto max-w-5xl px-6 py-24 min-h-[60vh]">
        <svg className="w-full h-[320px] overflow-visible" viewBox="0 0 1000 400" aria-hidden="true">
          <defs>
            <filter id="inkFilter">
              <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="2" />
              <feDisplacementMap in="SourceGraphic" scale="9" />
            </filter>
          </defs>
          <path
            ref={bpathRef}
            id="bp"
            pathLength={1}
            filter="url(#inkFilter)"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="18"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset="1"
            opacity="0.88"
            d="M40 300C200 120 320 380 480 240S760 90 960 210"
          />
          <g ref={brushRef} id="brsh">
            <path d="M0 0L14-26L30-14Z" fill="var(--ink)" />
            <path d="M14-22L82-150" stroke="#6b4a2b" strokeWidth="12" strokeLinecap="round" />
            <path d="M44-84l12 6M60-108l12 6" stroke="#3b2a18" strokeWidth="3" />
            <circle cx="86" cy="-156" r="6" fill="none" stroke="#6b4a2b" strokeWidth="3" />
          </g>
        </svg>
        <p className="brush text-3xl text-[var(--red)] mt-4">0–100 CV match score</p>
        <p className="brush text-2xl text-[var(--ink)]">0 invented salaries</p>
      </section>

      <svg className="torii mx-auto mt-[12vh] block w-[min(240px,50vw)] overflow-visible" viewBox="0 0 200 140" aria-hidden="true">
        <path pathLength={1} d="M10 28Q100 8 190 28" />
        <path pathLength={1} d="M28 54H172" />
        <path pathLength={1} d="M46 30V134" />
        <path pathLength={1} d="M154 30V134" />
      </svg>

      {/* Signature + Real Sign Up / Sign In */}
      <section id="sign" className="px-[8vw] py-24 text-center">
        <h2 className="brush text-[clamp(2.2rem,6vw,4.5rem)] mb-3">
          Write your name. That’s the sign-up.
        </h2>
        <p className="text-[var(--mute)] max-w-[48ch] mx-auto mb-8">
          Draw your name in ink, press the seal, then complete your credentials below to enter Vizva Job Board.
        </p>

        {/* Signature Pad */}
        <div
          ref={padRef}
          className={`relative max-w-[820px] mx-auto border-[2.5px] border-[var(--ink)] bg-[var(--paper2)] rounded-[6px_26px_6px_26px] shadow-[6px_7px_0_var(--ink)] ${
            sealed ? "sealed" : ""
          }`}
        >
          <canvas
            ref={sigRef}
            aria-label="Signature pad: draw your name"
            className="block w-full h-[260px] touch-none cursor-crosshair"
          />
          <div className="pointer-events-none absolute left-[8%] right-[8%] bottom-[26%] border-b-2 border-dashed border-[var(--mute)] opacity-40" />
          {!sealed && inked < 10 && (
            <div className="brush pointer-events-none absolute inset-0 grid place-items-center text-2xl text-[var(--mute)] opacity-60">
              Draw your name here
            </div>
          )}
          {sealed && (
            <div className="brush pointer-events-none absolute right-[6%] bottom-[8%] w-20 h-20 grid place-items-center bg-[var(--red)] text-[#f6efdc] text-5xl rounded-lg -rotate-8 shadow-md">
              入
            </div>
          )}
        </div>

        <div className="flex justify-center gap-4 mt-6 mb-12">
          <button
            type="button"
            onClick={() => {
              const cv = sigRef.current;
              if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
              setInked(0);
              setSealed(false);
            }}
            className="border-2 border-[var(--ink)] text-[var(--ink)] px-6 py-2 rounded-full text-sm cursor-pointer"
          >
            Start again
          </button>
          <button
            type="button"
            disabled={inked < 120 || sealed}
            onClick={() => setSealed(true)}
            className="brush text-lg text-[#f6efdc] bg-[var(--red)] px-7 py-2 rounded-[3px_18px_4px_22px/20px_4px_18px_3px] disabled:opacity-35 cursor-pointer"
          >
            {sealed ? "Sealed ✓" : "Seal my name"}
          </button>
        </div>

        {/* Real Auth Form */}
        <div className="max-w-lg mx-auto text-left border-2 border-[var(--ink)] bg-[var(--paper2)] p-8 rounded-[6px_24px_6px_24px] shadow-[5px_6px_0_var(--ink)]">
          <div className="flex gap-2 mb-6 border-b-2 border-[var(--ink)] pb-3">
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`brush flex-1 py-2 text-lg cursor-pointer rounded-[3px_12px_3px_12px] ${
                mode === "signup" ? "bg-[var(--red)] text-[#f6efdc]" : "text-[var(--mute)]"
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
              className={`brush flex-1 py-2 text-lg cursor-pointer rounded-[3px_12px_3px_12px] ${
                mode === "signin" ? "bg-[var(--red)] text-[#f6efdc]" : "text-[var(--mute)]"
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            {error && (
              <div className="border-2 border-[var(--red)] bg-[var(--red)]/10 p-3 text-[var(--red)] rounded">
                {error}
              </div>
            )}
            {mode === "signup" && (
              <div>
                <label className="block text-xs text-[var(--mute)] mb-1">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full bg-transparent border-b-2 border-[var(--ink)] py-2 focus:outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-[var(--mute)] mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.co.uk"
                className="w-full bg-transparent border-b-2 border-[var(--ink)] py-2 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--mute)] mb-1">Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-transparent border-b-2 border-[var(--ink)] py-2 focus:outline-none"
              />
            </div>
            {mode === "signup" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[var(--mute)] mb-1">Target Role</label>
                    <input
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      className="w-full bg-transparent border-b-2 border-[var(--ink)] py-2 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--mute)] mb-1">UK Location</label>
                    <input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-transparent border-b-2 border-[var(--ink)] py-2 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[var(--mute)] mb-1">Right to Work Status</label>
                  <select
                    value={rightToWorkStatus}
                    onChange={(e) => setRightToWorkStatus(e.target.value)}
                    className="w-full bg-[var(--paper2)] border-b-2 border-[var(--ink)] py-2 focus:outline-none"
                  >
                    <option value="UK Citizen">UK Citizen</option>
                    <option value="ILR / Settled">ILR / Settled Status</option>
                    <option value="Skilled Worker">Skilled Worker</option>
                    <option value="Needs Sponsorship">Needs Sponsorship</option>
                  </select>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="brush w-full mt-4 py-3 text-xl text-[#f6efdc] bg-[var(--red)] rounded-[3px_18px_4px_22px/20px_4px_18px_3px] shadow-[3px_4px_0_rgba(0,0,0,0.2)] disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? mode === "signup"
                  ? "Creating Account..."
                  : "Signing In..."
                : mode === "signup"
                ? "Enter Vizva Job Board →"
                : "Sign In →"}
            </button>
          </form>
        </div>
      </section>

      <div className="wave" aria-hidden="true" />
      <footer className="px-[8vw] py-10 border-t-2 border-[var(--ink)] text-sm text-[var(--mute)]">
        Vizva Job Board · Crafted by <b className="text-[var(--ink)]">Gaurav Srivastava</b>
      </footer>
    </div>
  );
}
