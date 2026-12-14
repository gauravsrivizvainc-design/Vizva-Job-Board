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
    <html lang="en" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Yuji+Boku&family=Poppins:wght@300;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">
        <ThreeHeroCanvas />
        <SmoothScrollProvider>
          <div className="relative z-10">{children}</div>
          <MenuOverlay />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
