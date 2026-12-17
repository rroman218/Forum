"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../lib/api";

export default function AcceptAnswerButton({
  answerId,
  isAccepted,
}: {
  answerId: number;
  isAccepted: boolean;
}) {
  const router = useRouter();
  const [accepted, setAccepted] = useState(isAccepted);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function toggleAccepted() {
    setLoading(true);
    setError("");
    try {
      const answer = await api<{ is_accepted: boolean }>(`/answers/${answerId}/accept`, {
        method: "POST",
      });
      setAccepted(answer.is_accepted);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося позначити відповідь.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={toggleAccepted}
        disabled={loading}
        className="rounded-md border border-[#e5e2ff] px-3 py-1.5 text-[10px] font-medium text-[#5145e5] disabled:opacity-60"
      >
        {loading ? "Зберігаємо…" : accepted ? "Зняти позначку найкращої" : "Позначити найкращою"}
      </button>
      {error && <p role="alert" className="mt-2 text-[10px] text-red-600">{error}</p>}
    </div>
  );
}
