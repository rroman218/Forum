"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import PageHeading from "../../../components/PageHeading";
import { QuestionCard, type ApiQuestion } from "../../../components/QuestionFeed";
import { api } from "../../../lib/api";

type PublicProfile = {
  id: number;
  name: string;
  created_at: string;
  questions_count: number;
  answers_count: number;
  accepted_count: number;
  comments_count: number;
  questions: ApiQuestion[];
};

export default function PublicUserPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [user, setUser] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const data = await api<PublicProfile>(`/users/${encodeURIComponent(id)}`);
        if (active) setUser(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Не вдалося завантажити профіль");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) loadUser();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return (
      <>
        <PageHeading title="Профіль користувача" subtitle="Публічна активність учасника спільноти." />
        <p className="rounded-xl bg-white p-6 text-center text-xs text-[#8995a8]">Завантаження профілю...</p>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <PageHeading title="Профіль користувача" subtitle="Публічна активність учасника спільноти." />
        <p className="rounded-xl bg-white p-6 text-sm text-[#8995a8]">{error || "Користувача не знайдено."}</p>
      </>
    );
  }

  const stats = [
    { n: user.questions_count, label: "Запитань" },
    { n: user.answers_count, label: "Відповідей" },
    { n: user.accepted_count, label: "Найкращих відповідей" },
    { n: user.comments_count, label: "Коментарів" },
  ];

  return (
    <>
      <PageHeading title={`Профіль: ${user.name}`} subtitle="Публічна активність учасника спільноти." />

      <section className="rounded-xl border border-[#e8edf4] bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#eeecff] text-xl font-bold text-[#5145e5]">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user.name}</h2>
            <p className="mt-1 text-[10px] text-[#8995a8]">Учасник спільноти</p>
            <p className="mt-1 text-[10px] text-[#a0aabb]">
              Зареєстрований {new Date(user.created_at).toLocaleDateString("uk-UA")}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="rounded-lg bg-[#f8f9fc] p-3">
              <p className="text-xl font-bold">{item.n}</p>
              <p className="text-[10px] text-[#8995a8]">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <h3 className="mb-3 mt-6 text-sm font-bold">Запитання користувача</h3>
      <div className="grid gap-3">
        {user.questions.length ? user.questions.map((question) => (
          <QuestionCard key={question.id} q={question} />
        )) : (
          <p className="rounded-xl bg-white p-6 text-xs text-[#8995a8]">Запитань поки немає.</p>
        )}
      </div>
    </>
  );
}
