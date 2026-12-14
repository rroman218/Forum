"use client";

import { useEffect, useState } from "react";
import PageHeading from "../../components/PageHeading";
import Link from "next/link";
import { Atom, BookOpen, Calculator, Code2, Database, Languages } from "lucide-react";
import { api } from "../../lib/api";

type Topic = { discipline: string; count: number };
const defaultTopics = ["Програмування", "Бази даних", "Математика", "Фізика", "Іноземні мови"];
const icons = [Code2, Calculator, Database, Atom, Languages, BookOpen];

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadTopics() {
      try {
        const serverTopics = await api<Topic[]>("/disciplines");
        if (!active) return;
        const map = new Map<string, Topic>();
        defaultTopics.forEach((discipline) => map.set(discipline.toLocaleLowerCase("uk"), { discipline, count: 0 }));
        serverTopics.forEach((item) => {
          const discipline = item.discipline?.trim();
          if (discipline) map.set(discipline.toLocaleLowerCase("uk"), { discipline, count: Number(item.count) || 0 });
        });
        setTopics([...map.values()].sort((a, b) => a.discipline.localeCompare(b.discipline, "uk")));
        setError("");
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Не вдалося завантажити дисципліни.");
      } finally { if (active) setLoading(false); }
    }
    loadTopics();
    return () => { active = false; };
  }, []);

  return <>
    <PageHeading title="Навчальні теми" subtitle="Обирай дисципліну та знаходь обговорення студентської спільноти." />
    {loading && <p className="rounded-xl bg-white p-5 text-xs text-[#8995a8]">Завантаження дисциплін...</p>}
    {error && <p role="alert" className="mb-3 rounded-xl bg-white p-4 text-xs text-red-600">{error}</p>}
    {!loading && !error && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {topics.map((topic, index) => { const Icon = icons[index % icons.length]; return <article key={topic.discipline} className="rounded-xl border border-[#e8edf4] bg-white p-5 hover:border-[#d8d3ff]">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0efff] text-[#5145e5]"><Icon size={19} /></div>
        <h2 className="mt-3 text-sm font-bold">{topic.discipline}</h2>
        <p className="mt-1 text-[10px] leading-4 text-[#8794a9]">Запитання та відповіді за цією дисципліною</p>
        <p className="mt-3 text-[10px] font-medium text-[#a0aabb]">{topic.count} запитань</p>
        <Link href={`/search?topic=${encodeURIComponent(topic.discipline)}`} className="mt-3 inline-block text-[10px] font-semibold text-[#5145e5]">Переглянути →</Link>
      </article>; })}
    </div>}
  </>;
}
