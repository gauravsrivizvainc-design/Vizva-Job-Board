import type { Metadata } from "next";
import "./globals.css";
import { ThreeHeroCanvas } from "@/components/ThreeHeroCanvas";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { MenuOverlay } from "@/components/MenuOverlay";

export const metadata: Metadata = {
  title: "Vizva Job Board — Discover Faster. Understand Instantly. Apply Smarter.",
  description:
    "AI-Powered UK Job Discovery, JD Intelligence, CV Matching & Application Management Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <ThreeHeroCanvas />
        <SmoothScrollProvider>
          <div className="relative z-10">{children}</div>
          <MenuOverlay />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
