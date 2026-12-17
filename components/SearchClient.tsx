"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { QuestionCard, type ApiQuestion } from "./QuestionFeed";
import { api } from "../lib/api";

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState
    <string | null>(null);
  const [questions, setQuestions] = useState
    <ApiQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const topic = new URLSearchParams(window.location.search).get("topic");
    setSelectedTopic(topic);
    async function loadQuestions() {
      try {
        const params = new URLSearchParams();
        if (topic) params.set("discipline", topic);
        const suffix = params.toString();
        const data = await api
          <ApiQuestion[]>(`/questions${suffix ? `?${suffix}` : ""}`);
        if (active) setQuestions(data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Не вдалося завантажити запитання.");
      } finally { if (active) setLoading(false); }
    }
    loadQuestions();
    return () => { active = false; };
  }, []);

  const results = useMemo(() => {
    const value = query.trim().toLocaleLowerCase("uk");
    return questions.filter((q) => !value || [q.title, q.body, q.discipline, ...(q.tags || [])].some((item) => (item || "").toLocaleLowerCase("uk").includes(value)));
  }, [query, questions]);

  return (
    <>

      <div className="rounded-xl border border-[#e8edf4] bg-white p-4">

        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-[#e4eaf3] px-3">
            <Search size={16} className="text-[#8995a8]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Введи ключові слова, тему або тег..." className="h-11 w-full text-xs outline-none" />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 text-[10px] text-[#8995a8]">
          <SlidersHorizontal size={13} />Пошук за заголовком і текстом запитання
        </div>

      </div>

      <div className="mt-5 flex items-center justify-between">
        <h2 className="text-sm font-bold">{selectedTopic ? `Запитання: ${selectedTopic}` : "Результати пошуку"}
        </h2>
        <span className="text-[10px] text-[#98a3b3]">Знайдено: {results.length}
        </span>
      </div>
      {loading ?
        <p className="mt-3 rounded-xl bg-white p-6 text-center text-xs text-[#8995a8]">Завантаження запитань...
        </p> : error ?
          <p role="alert" className="mt-3 rounded-xl bg-white p-6 text-xs text-red-600">{error}
          </p> :
          <div className="mt-3 grid gap-3">{results.length ? results.map((q) =>
            <QuestionCard key={q.id} q={q} />) :
            <div className="rounded-xl border border-dashed border-[#dfe4ed] bg-white p-10 text-center">
              <Search className="mx-auto text-[#a5afbf]" />
              <p className="mt-3 text-sm font-semibold">Нічого не знайдено
              </p>
              <p className="mt-1 text-xs text-[#8995a8]">Спробуй змінити пошуковий запит.
              </p>
            </div>}
          </div>}

    </>
  )
}
