"use client";
import { api } from "../lib/api";

import { useState, type FormEvent } from "react";
import { Plus, Send, X } from "lucide-react";

export default function AskForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [discipline, setDiscipline] = useState("Програмування");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState("");

  function addTag() {
    const tag = tagInput.trim();

    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags([...tags, tag]);
    }

    setTagInput("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedDiscipline = discipline.trim().replace(/\s+/g, " ");

    if (!normalizedDiscipline) {
        setError("Вкажи назву дисципліни.");
        return;
    }

    const questions = JSON.parse(
        localStorage.getItem("studentqa-questions") || "[]"
    );

    const question = {
        id: Date.now(),
        title,
        body,
        discipline: normalizedDiscipline,
        tags,
        score: 0,
        author_id: 0,
        author_name: "Демо-користувач",
        answers_count: 0,
        moderation_status: "approved",
        created_at: new Date().toISOString(),
    };

    localStorage.setItem(
        "studentqa-questions",
        JSON.stringify([question, ...questions])
    );

    // Повідомляємо інші компоненти про нове запитання
    window.dispatchEvent(
        new Event("studentqa-questions-updated")
    );

    setError("Запитання успішно опубліковано!");
}

  return (
    <form
      onSubmit={submit}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]"
    >
      <div className="rounded-xl border border-[#e8edf4] bg-white p-5 sm:p-6">
        <label className="auth-label" htmlFor="q-title">
          Заголовок запитання
        </label>
        <input
          id="q-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          minLength={10}
          maxLength={180}
          required
          placeholder="Наприклад: Як працює асинхронність у JavaScript?"
          className="auth-input-box"
        />
        <p className="mt-1 text-[10px] text-[#9aa5b5]">
          Сформулюй коротко та конкретно, що саме хочеш дізнатися.
        </p>

        <label className="auth-label mt-5" htmlFor="q-discipline">
          Дисципліна
        </label>
        <input
          id="q-discipline"
          value={discipline}
          onChange={(event) => setDiscipline(event.target.value)}
          required
          maxLength={100}
          placeholder="Наприклад, Програмування"
          className="auth-input-box"
        />

        <label className="auth-label mt-5" htmlFor="q-body">
          Детальний опис
        </label>
        <textarea
          id="q-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          minLength={20}
          required
          rows={10}
          placeholder="Опиши, що вже пробував, який результат отримав і що саме не виходить..."
          className="w-full rounded-lg border border-[#e4eaf3] p-3 text-xs leading-5 text-[#26344d] outline-none focus:border-[#6558f5] focus:ring-2 focus:ring-[#5145e5]/10"
        />

        <label className="auth-label mt-5" htmlFor="q-tag">
          Теги
        </label>
        <div className="flex gap-2">
          <input
            id="q-tag"
            value={tagInput}
            onChange={(event) => setTagInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addTag();
              }
            }}
            placeholder="Наприклад, JavaScript"
            className="auth-input-box"
          />
          <button
            type="button"
            onClick={addTag}
            className="rounded-lg border border-[#e4eaf3] px-3 text-xs text-[#5145e5]"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              type="button"
              key={tag}
              onClick={() => setTags(tags.filter((item) => item !== tag))}
              className="inline-flex items-center gap-1 rounded-md bg-[#f0efff] px-2 py-1 text-[10px] text-[#5145e5]"
            >
              {tag}
              <X size={11} />
            </button>
          ))}
        </div>

        {error && (
          <p role="status" className="mt-4 text-xs text-[#5145e5]">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button className="inline-flex items-center gap-2 rounded-lg bg-[#5145e5] px-5 py-3 text-xs font-semibold text-white">
            <Send size={14} /> Опублікувати запитання
          </button>
        </div>
      </div>

      <aside className="h-fit rounded-xl border border-[#e8edf4] bg-white p-4">
        <h3 className="text-xs font-bold">Поради для хорошого запитання</h3>
        <ul className="mt-3 space-y-3 text-[10px] leading-4 text-[#7c899e]">
          <li>• Напиши конкретний заголовок.</li>
          <li>• Додай контекст та приклади коду, якщо це потрібно.</li>
          <li>• Поясни, що саме ти вже пробував.</li>
          <li>• Додай до 5 релевантних тегів.</li>
          <li>• Не публікуй особисті дані.</li>
        </ul>
      </aside>
    </form>
  );
}
