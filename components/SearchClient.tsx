"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import {
    demoQuestions,
    QuestionCard,
    type ApiQuestion
} from "./QuestionFeed";

export default function SearchClient() {
    const [query, setQuery] = useState("");
    const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
    const [questions, setQuestions] = useState<ApiQuestion[]>(demoQuestions);

    useEffect(() => {
        function loadQuestions() {
            try {
                const savedQuestions: ApiQuestion[] = JSON.parse(
                    localStorage.getItem("studentqa-questions") || "[]"
                );

                setQuestions([
                    ...demoQuestions,
                    ...savedQuestions
                ]);
            } catch {
                setQuestions(demoQuestions);
            }
        }

        setSelectedTopic(
            new URLSearchParams(window.location.search).get("topic")
        );

        loadQuestions();

        window.addEventListener(
            "studentqa-questions-updated",
            loadQuestions
        );

        window.addEventListener("storage", loadQuestions);

        return () => {
            window.removeEventListener(
                "studentqa-questions-updated",
                loadQuestions
            );

            window.removeEventListener("storage", loadQuestions);
        };
    }, []);

    const results = useMemo(() => {
        const value = query.trim().toLocaleLowerCase("uk");

        return questions.filter((question) => {
            const matchesTopic = selectedTopic
                ? question.discipline.trim().toLocaleLowerCase("uk") ===
                  selectedTopic.trim().toLocaleLowerCase("uk")
                : true;

            const matchesQuery = !value ||
                [
                    question.title,
                    question.body,
                    question.discipline,
                    ...question.tags
                ].some((item) =>
                    item.toLocaleLowerCase("uk").includes(value)
                );

            return matchesTopic && matchesQuery;
        });
    }, [query, selectedTopic, questions]);

    return (
        <>
            <div className="rounded-xl border border-[#e8edf4] bg-white p-4">
                <div className="flex gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-lg border border-[#e4eaf3] px-3">
                        <Search size={16} className="text-[#8995a8]" />

                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Введи ключові слова, тему або тег..."
                            className="h-11 w-full text-xs outline-none"
                        />
                    </div>
                </div>

                <div className="mt-3 flex items-center gap-2 text-[10px] text-[#8995a8]">
                    <SlidersHorizontal size={13} />
                    Пошук за заголовком і текстом запитання
                </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
                <h2 className="text-sm font-bold">
                    {selectedTopic
                        ? `Запитання: ${selectedTopic}`
                        : "Результати пошуку"}
                </h2>

                <span className="text-[10px] text-[#98a3b3]">
                    Знайдено: {results.length}
                </span>
            </div>

            <div className="mt-3 grid gap-3">
                {results.length ? (
                    results.map((item) => (
                        <QuestionCard key={item.id} q={item} />
                    ))
                ) : (
                    <div className="rounded-xl border border-dashed border-[#dfe4ed] bg-white p-10 text-center">
                        <Search className="mx-auto text-[#a5afbf]" />

                        <p className="mt-3 text-sm font-semibold">
                            Нічого не знайдено
                        </p>

                        <p className="mt-1 text-xs text-[#8995a8]">
                            Спробуй змінити пошуковий запит.
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}
