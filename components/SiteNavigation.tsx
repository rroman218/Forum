"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  GraduationCap,
  Plus,
  Search,
} from "lucide-react";


export default function SiteNavigation() {
  const [user, setUser] = useState<{ name: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("studentqa-user");
    if (storedUser) setUser(JSON.parse(storedUser));
  }, []);

  function logout() {
    localStorage.removeItem("studentqa-user");
    setUser(null);
    window.location.href = "/login";
  }

  return (
    <>
      <header className="sticky top-0 z-30 h-[66px] border-b border-[#e9edf5] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5145e5] text-white">
              <GraduationCap size={21} />
            </span>
            <span className="text-[17px] font-bold tracking-tight">
              Student<span className="text-[#5145e5]">Q&A</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/ask"
              className="hidden items-center gap-1.5 rounded-lg bg-[#5145e5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] sm:flex"
            >
              <Plus size={15} /> Створити запитання
            </Link>
            <button
              aria-label="Сповіщення"
              className="relative rounded-lg p-2 text-[#8794a9] hover:bg-[#f4f3ff]"
            >
              <Bell size={18} />
            </button>
            <Link
              href={user ? "/profile" : "/login"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eeecff] text-xs font-bold text-[#5145e5]"
            >
              {user?.name?.slice(0, 1).toUpperCase() || "Г"}
            </Link>
          </div>
        </div>
      </header>

    </>
  );
}
