"use client";
import { api } from "../lib/api";

import { useState, type FormEvent } from "react";

export default function AnswerForm({ questionId }: { questionId: number }) {
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      await api(`/questions/${questionId}/answers`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setBody("");
      setMessage("Відповідь опубліковано!");
      window.location.reload();
    } catch (err: any) {
      setMessage(err.message || "Помилка. Перевір, чи ти увійшов в акаунт.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 border-t border-[#edf0f5] pt-4">
      <label htmlFor="answer-body" className="auth-label">
        Твоя відповідь
      </label>
      <textarea
        id="answer-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        minLength={10}
        required
        rows={4}
        className="w-full rounded-lg border border-[#e4eaf3] p-3 text-xs leading-5 outline-none focus:border-[#6558f5]"
        placeholder="Поділися поясненням або прикладом..."
      />
      {message && (
        <p role="status" className="mt-2 text-xs text-[#5145e5]">
          {message}
        </p>
      )}
      <button className="mt-3 rounded-lg bg-[#5145e5] px-4 py-2.5 text-[11px] font-semibold text-white">
        Опублікувати відповідь
      </button>
    </form>
  );
}
