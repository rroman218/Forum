"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GraduationCap, Plus, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "../lib/api";

type CurrentUser = { id: number; name: string; email: string };

export default function SiteNavigation() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      return;
    }

    try {
      const current = await api<CurrentUser>("/auth/me");
      setUser(current);
      localStorage.setItem("studentqa-user", JSON.stringify(current));
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("studentqa-user");
      setUser(null);
    }
  }, []);

  useEffect(() => {
    loadUser();

    const handleAuthChange = () => loadUser();
    window.addEventListener("studentqa-auth-change", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("studentqa-auth-change", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, [loadUser]);

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("studentqa-user");
    setUser(null);
    window.dispatchEvent(new Event("studentqa-auth-change"));
    router.push("/login");
    router.refresh();
  }

  return (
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
          {user && (
            <Link
              href="/ask"
              className="hidden items-center gap-1.5 rounded-lg bg-[#5145e5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] sm:flex"
            >
              <Plus size={15} /> Створити запитання
            </Link>
          )}

          {user ? (
            <>
              <Link
                href="/profile"
                title={user.name}
                aria-label={`Профіль: ${user.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eeecff] text-xs font-bold text-[#5145e5]"
              >
                {user.name.slice(0, 1).toUpperCase()}
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Вийти"
                aria-label="Вийти з акаунта"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8492a8] hover:bg-[#f2f3f9] hover:text-[#5145e5]"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eeecff] text-xs font-bold text-[#5145e5]"
              aria-label="Увійти"
              title="Увійти"
            >
              Г
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
