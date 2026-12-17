"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Flag, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";

type QueueStatus = "needs_review" | "rejected";
type Access = "loading" | "guest" | "denied" | "moderator";

interface QueueItem {
  target_type: "question" | "answer" | "comment";
  target_id: number;
  question_id: number;
  title: string;
  body: string;
  author_name: string;
  created_at: string;
  reason: string | null;
  confidence: number | null;
}

interface Stats {
  pending: number;
  approved: number;
  needs_review: number;
  rejected: number;
}

const itemKey = (item: QueueItem) => `${item.target_type}-${item.target_id}`;

export default function ModerationQueue() {
  const [access, setAccess] = useState<Access>("loading");
  const [tab, setTab] = useState<QueueStatus>("needs_review");
  const [stats, setStats] = useState<Stats | null>(null);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  // 1. Чи користувач увійшов і чи він модератор
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      setAccess("guest");
      return;
    }
    api<{ moderator: boolean }>("/moderation/access")
      .then((res) => setAccess(res.moderator ? "moderator" : "denied"))
      .catch(() => setAccess("guest")); // 401: токен прострочений
  }, []);

  const loadStats = useCallback(() => {
    api<Stats>("/moderation/stats").then(setStats).catch(() => {});
  }, []);

  // 2. Черга для вибраної вкладки
  useEffect(() => {
    if (access !== "moderator") return;
    let cancelled = false;
    setLoadingList(true);
    setError("");
    api<QueueItem[]>(`/moderation/queue?status=${tab}`)
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [access, tab, loadStats]);

  async function decide(item: QueueItem, verdict: "approved" | "rejected") {
    setBusyKey(itemKey(item));
    setError("");
    try {
      await api(`/moderation/${item.target_type}/${item.target_id}`, {
        method: "PATCH",
        body: JSON.stringify({ verdict }),
      });
      setItems((prev) => prev.filter((i) => itemKey(i) !== itemKey(item)));
      loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося зберегти рішення");
    } finally {
      setBusyKey(null);
    }
  }

  if (access === "loading") {
    return <p className="text-xs text-[#8995a8]">Завантаження...</p>;
  }

  if (access === "guest") {
    return (
      <div className="rounded-xl border border-[#e8edf4] bg-white p-5">
        <ShieldCheck size={20} className="text-[#5145e5]" />
        <h2 className="mt-2 text-sm font-bold">Потрібен вхід</h2>
        <p className="mt-2 text-xs text-[#8995a8]">
          Щоб бачити чергу модерації, увійдіть в обліковий запис модератора.
        </p>
        <Link href="/login" className="mt-3 inline-block text-xs font-semibold text-[#5145e5]">
          Увійти →
        </Link>
      </div>
    );
  }

  if (access === "denied") {
    return (
      <div className="rounded-xl border border-[#e8edf4] bg-white p-5">
        <ShieldCheck size={20} className="text-[#5145e5]" />
        <h2 className="mt-2 text-sm font-bold">Немає доступу</h2>
        <p className="mt-2 text-xs text-[#8995a8]">Ця сторінка доступна лише модераторам.</p>
      </div>
    );
  }

  const cards = [
    { n: stats?.needs_review ?? 0, t: "На перевірці", Icon: Flag },
    { n: stats?.rejected ?? 0, t: "Відхилено AI", Icon: AlertTriangle },
    { n: stats?.approved ?? 0, t: "Схвалено", Icon: CheckCircle2 },
  ];

  const tabs: { id: QueueStatus; label: string }[] = [
    { id: "needs_review", label: "На перевірці" },
    { id: "rejected", label: "Відхилені AI" },
  ];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(({ n, t, Icon }) => (
          <div key={t} className="rounded-xl border border-[#e8edf4] bg-white p-4">
            <Icon size={17} className="text-[#6559df]" />
            <p className="mt-2 text-xl font-bold">{n}</p>
            <p className="text-[10px] text-[#8995a8]">{t}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === t.id
                ? "bg-[#5145e5] text-white"
                : "border border-[#e8edf4] bg-white text-[#5b6678] hover:bg-[#f5f6fb]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-xs text-[#c0392b]">{error}</p>}

      <div className="mt-4 space-y-3">
        {loadingList && <p className="text-xs text-[#8995a8]">Завантаження...</p>}

        {!loadingList && items.length === 0 && !error && (
          <div className="rounded-xl border border-[#e8edf4] bg-white p-5 text-xs text-[#8995a8]">
            {tab === "needs_review" ? "Черга порожня: усе перевірено." : "Відхилених AI записів немає."}
          </div>
        )}

        {items.map((item) => {
          const busy = busyKey === itemKey(item);
          return (
            <div key={itemKey(item)} className="rounded-xl border border-[#e8edf4] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#8995a8]">
                <span className="rounded bg-[#f1f0ff] px-2 py-0.5 font-semibold text-[#5145e5]">
                  {item.target_type === "question"
                    ? "Запитання"
                    : item.target_type === "answer"
                      ? "Відповідь"
                      : "Коментар"}
                </span>
                <span>{item.author_name}</span>
                <span>{new Date(item.created_at).toLocaleString("uk-UA")}</span>
              </div>

              <Link
                href={`/questions/${item.question_id}`}
                className="mt-2 block text-sm font-bold hover:text-[#5145e5]"
              >
                {item.title}
              </Link>
              <p className="mt-1 line-clamp-3 text-xs text-[#5b6678]">{item.body}</p>

              <p className="mt-3 rounded-lg bg-[#f7f8fc] px-3 py-2 text-[11px] text-[#5b6678]">
                <span className="font-semibold">AI:</span> {item.reason ?? "без пояснення"}
                {item.confidence !== null && (
                  <span className="text-[#8995a8]"> · впевненість {Math.round(item.confidence * 100)}%</span>
                )}
              </p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide(item, "approved")}
                  className="rounded-lg bg-[#5145e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338ca] disabled:opacity-50"
                >
                  Схвалити
                </button>
                {tab === "needs_review" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => decide(item, "rejected")}
                    className="rounded-lg border border-[#f3c7c7] px-3 py-1.5 text-xs font-semibold text-[#c0392b] hover:bg-[#fdf2f2] disabled:opacity-50"
                  >
                    Відхилити
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
