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
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--paper)] shadow-lg cursor-pointer"
      >
        <Menu className="h-4 w-4" />
        Menu
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[var(--red)] p-8 text-[#f6efdc]">
          <div className="flex items-center justify-between border-b border-[#f6efdc]/25 pb-4">
            <span className="text-sm font-mono opacity-85">
              LONDON, UK · {ukTime}
            </span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-full border border-[#f6efdc]/40 p-2 hover:bg-[#f6efdc]/15 cursor-pointer"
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
                className="brush flex items-baseline gap-4 border-b border-[#f6efdc]/20 pb-3 text-3xl tracking-tight hover:opacity-75 transition-opacity sm:text-4xl"
              >
                <span className="font-sans text-sm opacity-70">{item.num}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="text-center text-xs opacity-75">
            Vizva Job Board · Crafted by Gaurav Srivastava
          </div>
        </div>
      )}
    </>
  );
}
