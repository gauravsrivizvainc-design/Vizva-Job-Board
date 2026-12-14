"use client";

import React, { useEffect, useRef } from "react";

export function JapaneseExtras() {
  const sakRef = useRef<HTMLCanvasElement | null>(null);
  const ninjaRef = useRef<HTMLDivElement | null>(null);
  const ninRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tor = document.querySelectorAll<SVGPathElement>(".torii path");

    const torii = () => {
      if (RM) {
        tor.forEach((e) => (e.style.strokeDashoffset = "0"));
        return;
      }
      const s = document.querySelector(".torii");
      if (!s) return;
      const r = s.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.7)));
      tor.forEach((e, i) => {
        e.style.strokeDashoffset = String(1 - Math.min(1, Math.max(0, p * 1.6 - i * 0.18)));
      });
    };
    torii();
    if (RM) return;

    const R = (a: number, b: number) => a + Math.random() * (b - a);
    const sl = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    // Ink splash on click
    const onClick = (e: MouseEvent) => {
      for (let i = 0; i < 7; i++) {
        const d = document.createElement("i");
        const a = R(0, 6.28);
        const r = R(10, 46);
        const z = R(6, 16);
        d.className = "drop";
        d.style.cssText = `left:${e.clientX + Math.cos(a) * r}px;top:${
          e.clientY + Math.sin(a) * r
        }px;width:${z}px;height:${z}px`;
        document.body.appendChild(d);
        setTimeout(() => d.remove(), 900);
      }
    };
    document.addEventListener("click", onClick);

    // Sakura petals
    let vel = 0;
    let pv = window.scrollY;
    const sk = sakRef.current;
    const sg = sk?.getContext("2d");
    const sr = () => {
      if (!sk) return;
      sk.width = window.innerWidth;
      sk.height = window.innerHeight;
    };
    sr();
    window.addEventListener("resize", sr);

    const P = Array.from({ length: 26 }, () => ({
      x: R(0, window.innerWidth),
      y: R(0, window.innerHeight),
      s: R(4, 9),
      v: R(0.4, 1.2),
      w: R(0, 6.28),
      r: R(0, 6.28),
    }));

    let sakRaf = 0;
    const sl2 = () => {
      if (sk && sg) {
        const W = window.innerWidth;
        const H = window.innerHeight;
        sg.clearRect(0, 0, sk.width, sk.height);
        vel *= 0.92;
        const t = Date.now() / 1000;
        P.forEach((p) => {
          p.y += p.v + Math.abs(vel) * 0.08;
          p.x += Math.sin(t + p.w) * 0.6 + vel * 0.04;
          p.r += 0.02 + Math.abs(vel) * 0.002;
          if (p.y > H + 12) {
            p.y = -12;
            p.x = R(0, W);
          }
          if (p.x > W + 12) p.x = -12;
          if (p.x < -12) p.x = W + 12;
          sg.save();
          sg.translate(p.x, p.y);
          sg.rotate(p.r);
          sg.scale(1, 0.55);
          sg.fillStyle = "rgba(232,160,154,.6)";
          sg.beginPath();
          sg.arc(0, 0, p.s, 0, 6.283);
          sg.fill();
          sg.restore();
        });
      }
      sakRaf = requestAnimationFrame(sl2);
    };
    sakRaf = requestAnimationFrame(sl2);

    // Free-will Ninja
    const nj = ninjaRef.current;
    const nin = ninRef.current;
    let busy = false;
    let last = 0;
    let started = false;
    let loopTimer: ReturnType<typeof setTimeout> | null = null;

    const an = (el: HTMLElement, k: Keyframe[], o: KeyframeAnimationOptions) =>
      el.animate(k, Object.assign({ fill: "forwards" as FillMode }, o)).finished;

    const puff = (x: number, y: number) => {
      const p = document.createElement("i");
      p.className = "puff";
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 700);
    };

    const hide = () => {
      if (!nj || !nin) return;
      nj.getAnimations().concat(nin.getAnimations()).forEach((a) => a.cancel());
      nj.style.opacity = "0";
      nj.classList.remove("fast", "hang");
      nin.style.transformOrigin = "";
    };

    const place = (x: number, y: number) => {
      if (!nj) return;
      nj.style.left = `${x}px`;
      nj.style.top = `${y}px`;
      nj.style.opacity = "1";
    };

    const dash = () => {
      if (!nj) return Promise.resolve();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const f = Math.random() < 0.5 ? 1 : -1;
      const a = f > 0 ? -140 : W + 140;
      const b = f > 0 ? W + 140 : -140;
      place(0, R(0.12, 0.82) * H);
      nj.classList.add("fast");
      return an(
        nj,
        [{ transform: `translateX(${a}px) scaleX(${f})` }, { transform: `translateX(${b}px) scaleX(${f})` }],
        { duration: R(240, 380), easing: "linear" }
      ).then(hide);
    };

    const leap = () => {
      if (!nj) return Promise.resolve();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const f = Math.random() < 0.5 ? 1 : -1;
      const a = f > 0 ? -100 : W + 100;
      const b = f > 0 ? W + 100 : -100;
      const m = (a + b) / 2;
      place(0, R(0.45, 0.85) * H);
      return an(
        nj,
        [
          { transform: `translate(${a}px,0) scaleX(${f}) rotate(0deg)` },
          { transform: `translate(${m}px,-${R(180, 320)}px) scaleX(${f}) rotate(360deg)`, offset: 0.5 },
          { transform: `translate(${b}px,0) scaleX(${f}) rotate(720deg)` },
        ],
        { duration: R(900, 1300), easing: "ease-in-out" }
      ).then(hide);
    };

    const hang = () => {
      if (!nj || !nin) return Promise.resolve();
      const W = window.innerWidth;
      const d = R(140, 300);
      const up = `translateY(-${d + 100}px)`;
      place(R(0.08, 0.92) * W - 42, d);
      nj.classList.add("hang");
      nin.style.transformOrigin = `50% ${-d}px`;
      return an(nj, [{ transform: up }, { transform: "translateY(0)" }], {
        duration: 220,
        easing: "cubic-bezier(.2,1.4,.5,1)",
      })
        .then(() =>
          an(nin, [{ transform: "rotate(-16deg)" }, { transform: "rotate(16deg)" }], {
            duration: 700,
            iterations: 4,
            direction: "alternate",
            easing: "ease-in-out",
          })
        )
        .then(() => an(nj, [{ transform: "translateY(0)" }, { transform: up }], { duration: 450, easing: "ease-in" }))
        .then(hide);
    };

    const peek = () => {
      if (!nj) return Promise.resolve();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const L = Math.random() < 0.5;
      const f = L ? 1 : -1;
      const hd = L ? -84 : 84;
      const sh = L ? -34 : 34;
      place(L ? 0 : W - 84, R(0.2, 0.78) * H);
      const t = (x: number, r: number) => `translateX(${x}px) scaleX(${f}) rotate(${r}deg)`;
      return an(nj, [{ transform: t(hd, 0) }, { transform: t(sh, f * -8) }], { duration: 380, easing: "ease-out" })
        .then(() => sl(R(1400, 2800)))
        .then(() => an(nj, [{ transform: t(sh, f * -8) }, { transform: t(hd, 0) }], { duration: 200 }))
        .then(hide);
    };

    const toss = () => {
      if (!nj) return Promise.resolve();
      const W = window.innerWidth;
      const H = window.innerHeight;
      const L = Math.random() < 0.5;
      const f = L ? 1 : -1;
      const y = R(0.25, 0.7) * H;
      const x = L ? 24 : W - 108;
      const tx = R(0.3, 0.7) * W;
      const ty = R(0.15, 0.85) * H;
      place(x, y);
      nj.style.transform = `scaleX(${f})`;
      puff(x + 42, y + 42);
      return sl(350)
        .then(() => {
          const s = document.createElement("i");
          s.className = "shu";
          s.style.left = `${x + 42}px`;
          s.style.top = `${y + 30}px`;
          document.body.appendChild(s);
          an(
            s,
            [
              { transform: "translate(0,0) rotate(0deg)" },
              { transform: `translate(${tx - x - 42}px,${ty - y - 30}px) rotate(900deg)` },
            ],
            { duration: 420, easing: "cubic-bezier(.3,.7,.5,1)" }
          ).then(() => {
            puff(tx, ty);
            setTimeout(() => (s.style.opacity = "0"), 2200);
            setTimeout(() => s.remove(), 2900);
          });
          return sl(500);
        })
        .then(() => {
          puff(x + 42, y + 42);
          hide();
          nj.style.transform = "";
        });
    };

    const acts = [dash, leap, hang, peek, toss];
    const fastW = [3, 3, 1, 1, 2];
    const slowW = [1, 1, 2, 3, 2];
    const pick = () => {
      const w = Math.abs(vel) > 25 ? fastW : slowW;
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      let k = 0;
      while (r > w[k]) {
        r -= w[k];
        k++;
      }
      return acts[k];
    };

    const run = () => {
      if (busy || document.hidden) return;
      busy = true;
      pick()().then(
        () => {
          busy = false;
          last = Date.now();
        },
        () => {
          hide();
          busy = false;
        }
      );
    };

    const loop = () => {
      loopTimer = setTimeout(() => {
        run();
        loop();
      }, R(2200, 5600));
    };

    const onScroll = () => {
      vel = window.scrollY - pv;
      pv = window.scrollY;
      torii();
      if (!started) {
        started = true;
        setTimeout(run, 700);
        loop();
      } else if (!busy && Date.now() - last > 1500 && Math.random() < 0.04) {
        run();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(sakRaf);
      if (loopTimer) clearTimeout(loopTimer);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", sr);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <canvas ref={sakRef} id="sak" className="pointer-events-none fixed inset-0 z-[3]" />
      <div
        ref={ninjaRef}
        id="ninja"
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[28] h-[84px] w-[84px] opacity-0"
      >
        <div ref={ninRef} id="nin" className="relative h-[84px] w-[84px]">
          <div className="rope" />
          <div className="streak" />
          <svg viewBox="0 0 84 84" className="block h-[84px] w-[84px] overflow-visible">
            <path className="nr" d="M28 30C14 24 8 36 -2 32C6 42 14 42 28 38Z" />
            <g className="leg">
              <rect className="nb" x="36" y="62" width="9" height="18" rx="4" />
            </g>
            <g className="leg b">
              <rect className="nb" x="46" y="62" width="9" height="18" rx="4" />
            </g>
            <rect className="nb" x="30" y="40" width="30" height="28" rx="11" />
            <rect className="nr" x="30" y="52" width="30" height="5" />
            <circle className="nb" cx="45" cy="28" r="18" />
            <rect className="nf" x="38" y="22" width="26" height="10" rx="5" />
            <circle className="ne" cx="49" cy="27" r="2.6" />
            <circle className="ne" cx="58" cy="27" r="2.6" />
            <rect className="nr" x="27" y="17" width="38" height="5" rx="2" transform="rotate(-5 45 20)" />
            <path className="nr" d="M27 19C18 12 16 20 8 14C14 24 22 24 28 22Z" />
            <rect className="nb" x="52" y="44" width="16" height="7" rx="3.5" />
          </svg>
        </div>
      </div>
    </>
  );
}
