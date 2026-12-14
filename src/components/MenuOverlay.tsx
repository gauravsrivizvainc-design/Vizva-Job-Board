"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const LINKS = [
  { num: "01", label: "Job Command Centre", href: "/" },
  { num: "02", label: "3D CRT Experience", href: "/crt" },
  { num: "03", label: "Upload Resume & Match", href: "/onboarding" },
  { num: "04", label: "Sign Up / Sign In", href: "/signup" },
  { num: "05", label: "Admin & Risk Control", href: "/admin" },
  { num: "06", label: "Facts & Architecture", href: "/facts" },
];

export function MenuOverlay() {
  const [open, setOpen] = useState(false);
  const [ukTime, setUkTime] = useState("");

  useEffect(() => {
    const update = () => {
      setUkTime(
        new Date().toLocaleTimeString("en-GB", {
          timeZone: "Europe/London",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/90 px-4 py-2 text-xs font-semibold text-zinc-100 shadow-xl backdrop-blur-md hover:border-indigo-400 cursor-pointer"
      >
        <Menu className="h-4 w-4" />
        Menu
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950/95 p-8 text-zinc-100 backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <span className="text-xs font-mono text-zinc-400">
              LONDON, UK · {ukTime}
            </span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-full border border-zinc-800 p-2 hover:bg-zinc-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="mx-auto w-full max-w-2xl space-y-4">
            {LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 border-b border-zinc-900 pb-3 text-2xl font-bold tracking-tight hover:text-indigo-400 transition-colors sm:text-3xl"
              >
                <span className="font-mono text-sm text-indigo-400">{item.num}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="text-center text-xs text-zinc-500">
            Vizva Job Board · Crafted by Gaurav Srivastava
          </div>
        </div>
      )}
    </>
  );
}
