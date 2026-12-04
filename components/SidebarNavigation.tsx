"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CircleHelp, Home, LogOut, Search, ShieldCheck, Tags, UserRound } from "lucide-react";
import { useEffect, useState } from "react";

const navigation = [
  { href: "/", label: "Головна", icon: Home },
  { href: "/search", label: "Пошук запитань", icon: Search },
  { href: "/topics", label: "Навчальні теми", icon: BookOpen },
  { href: "/tags/python", label: "Популярні теги", icon: Tags },
  { href: "/profile", label: "Мій профіль", icon: UserRound },
];

export default function SidebarNavigation() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("studentqa-user");
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); }
      catch { localStorage.removeItem("studentqa-user"); }
    }
  }, []);

  function logout() {
    localStorage.removeItem("studentqa-user");
    setUser(null);
    window.location.href = "/login";
  }

  return (
        <aside className="hidden md:block">
          <div className="sticky top-[88px]">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.12em] text-[#a2adbd]">
              Меню
            </p>
            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const selected =
                  pathname === item.href ||
                  (item.href === "/tags/python" && pathname.startsWith("/tags"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-medium transition ${
                      selected
                        ? "bg-[#efedff] text-[#5145e5]"
                        : "text-[#6e7b91] hover:bg-white hover:text-[#5145e5]"
                    }`}
                  >
                    <Icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="my-5 border-t border-[#e9edf5]" />
            <Link
              href="/ask"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-medium text-[#6e7b91] hover:bg-white"
            >
              <CircleHelp size={16} /> Поставити запитання
            </Link>
            <Link
              href="/moderation"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-medium text-[#6e7b91] hover:bg-white"
            >
              <ShieldCheck size={16} /> Модерація
            </Link>

            <div className="mt-8 rounded-xl border border-[#e8e5ff] bg-[#f1efff] p-3.5">
              <p className="text-xs font-semibold text-[#4439bc]">Навчайся разом</p>
              <p className="mt-1 text-[10px] leading-4 text-[#7772aa]">
                Ділися знаннями та допомагай іншим студентам.
              </p>
              <Link
                href="/topics"
                className="mt-3 inline-block text-[10px] font-semibold text-[#5145e5]"
              >
                Переглянути теми →
              </Link>
            </div>

            <div className="mt-5">
              {user ? (
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-3 py-2 text-[11px] text-[#8994a7] hover:text-red-600"
                >
                  <LogOut size={15} /> Вийти
                </button>
              ) : (
                <Link
                  href="/login"
                  className="block px-3 py-2 text-[11px] text-[#8994a7]"
                >
                  Увійти в акаунт
                </Link>
              )}
            </div>
          </div>
        </aside>
  );
}
