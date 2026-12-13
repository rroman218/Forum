import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import SiteFrame from "../components/SiteFrame";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "StudentQ&A — студентська спільнота",
    template: "%s | StudentQ&A",
  },
  description:
    "Став запитання, ділися знаннями та знаходь відповіді разом зі студентами.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="uk"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f7f8fc] text-[#202b45]">
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  );
}
