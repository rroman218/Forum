"use client";

import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface ModerationResult {
  verdict: "approved" | "rejected" | "needs_review";
  reason: string | null;
  manual_verdict: "approved" | "rejected" | null;
  final_verdict: "approved" | "rejected" | "needs_review";
}

interface Props {
  type: "question" | "answer" | "comment";
  id: number;
}

// Невеликий бейдж зі статусом модерації. Нічого не показує, якщо перевірок не було.
export default function ModerationBadge({ type, id }: Props) {
  const [result, setResult] = useState<ModerationResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<ModerationResult | null>(`/moderation/${type}/${id}`)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [type, id]);

  if (!result) return null;

  let label = "Перевірено AI";
  let style = "bg-[#e8f7ee] text-[#1e7a46]";

  if (result.final_verdict === "needs_review") {
    label = "На перевірці";
    style = "bg-[#fff4de] text-[#b26a00]";
  } else if (result.final_verdict === "rejected") {
    label = "Відхилено";
    style = "bg-[#fdecec] text-[#c0392b]";
  } else if (result.manual_verdict === "approved") {
    label = "Схвалено модератором";
  }

  return (
    <span
      title={result.reason ?? undefined}
      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${style}`}
    >
      {label}
    </span>
  );
}
