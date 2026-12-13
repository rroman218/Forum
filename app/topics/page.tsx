"use client";

import { useEffect, useState } from "react";
import PageHeading from "../../components/PageHeading";
import Link from "next/link";
import {
    Atom,
    BookOpen,
    Calculator,
    Code2,
    Database,
    Languages
} from "lucide-react";

import { demoQuestions } from "../../components/QuestionFeed";

const defaultTopics = [
    "Програмування",
    "Бази даних",
    "Математика",
    "Фізика",
    "Іноземні мови"
];

const icons = [
    Code2,
    Calculator,
    Database,
    Atom,
    Languages,
    BookOpen
];

type Topic = {
    discipline: string;
    count: number;
};

export default function TopicsPage() {
    const [topics, setTopics] = useState<Topic[]>([]);

    useEffect(() => {
        function loadTopics() {
            const savedQuestions = JSON.parse(
                localStorage.getItem("studentqa-questions") || "[]"
            );

            const allQuestions = [
                ...demoQuestions,
                ...savedQuestions
            ];

            const topicMap = new Map<string, Topic>();

            // Початкові дисципліни
            defaultTopics.forEach((discipline) => {
                topicMap.set(discipline.toLocaleLowerCase("uk"), {
                    discipline,
                    count: 0
                });
            });

            // Додаємо дисципліни із запитань
            allQuestions.forEach((question) => {
                const discipline = question.discipline.trim();
                const key = discipline.toLocaleLowerCase("uk");

                if (!discipline) return;

                const existing = topicMap.get(key);

                if (existing) {
                    existing.count++;
                } else {
                    topicMap.set(key, {
                        discipline,
                        count: 1
                    });
                }
            });

            setTopics(Array.from(topicMap.values()));
        }

        loadTopics();

        window.addEventListener(
            "studentqa-questions-updated",
            loadTopics
        );

        window.addEventListener("storage", loadTopics);

        return () => {
            window.removeEventListener(
                "studentqa-questions-updated",
                loadTopics
            );

            window.removeEventListener("storage", loadTopics);
        };
    }, []);

    return (
        <>
            <PageHeading
                title="Навчальні теми"
                subtitle="Обирай дисципліну та знаходь обговорення студентської спільноти."
            />

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {topics.map((topic, index) => {
                    const Icon = icons[index % icons.length];

                    return (
                        <article
                            key={topic.discipline}
                            className="rounded-xl border border-[#e8edf4] bg-white p-5 hover:border-[#d8d3ff]"
                        >
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0efff] text-[#5145e5]">
                                <Icon size={19} />
                            </div>

                            <h2 className="mt-3 text-sm font-bold">
                                {topic.discipline}
                            </h2>

                            <p className="mt-1 text-[10px] leading-4 text-[#8794a9]">
                                Запитання та відповіді за цією дисципліною
                            </p>

                            <p className="mt-3 text-[10px] font-medium text-[#a0aabb]">
                                {topic.count} запитань
                            </p>

                            <Link
                                href={`/search?topic=${encodeURIComponent(topic.discipline)}`}
                                className="mt-3 inline-block text-[10px] font-semibold text-[#5145e5]"
                            >
                                Переглянути →
                            </Link>
                        </article>
                    );
                })}
            </div>
        </>
    );
}
