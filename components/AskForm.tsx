"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Send, X } from "lucide-react";
import { api } from "../lib/api";

type CreatedQuestion = {
  id: number;
  title: string;
  moderation_status?: string;
};

export default function AskForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [discipline, setDiscipline] = useState("Програмування");
  const [disciplineOptions, setDisciplineOptions] = useState<string[]>([]);
  const [disciplineHint, setDisciplineHint] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    api<{ discipline: string }[]>("/disciplines")
      .then((items) => {
        if (active) setDisciplineOptions(items.map((item) => item.discipline));
      })
      .catch(() => {
        if (active) setDisciplineHint("Не вдалося завантажити підказки; нову дисципліну можна ввести вручну.");
      });
    return () => {
      active = false;
    };
  }, []);

  function addTag() {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag) && tags.length < 5) {
      setTags((current) => [...current, tag]);
    }
    setTagInput("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNeedLogin(false);

    const normalizedDiscipline = discipline.trim().replace(/\s+/g, " ");
    if (!normalizedDiscipline) {
      setError("Вкажи назву дисципліни.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setNeedLogin(true);
      router.push("/login?callbackUrl=/ask");
      return;
    }

    setLoading(true);
    try {
      // Запитання зберігається на сервері з author_id з JWT та проходить модерацію
      const created = await api<CreatedQuestion>("/questions", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          discipline: normalizedDiscipline,
          tags,
        }),
      });

      window.dispatchEvent(new Event("studentqa-questions-updated"));

      if (created.moderation_status === "needs_review") {
        setError("Запитання надіслано та очікує перевірки модератором.");
        return;
      }

      router.push("/profile");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося опублікувати запитання.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="rounded-xl border border-[#e8edf4] bg-white p-5 sm:p-6">
        <label className="auth-label" htmlFor="q-title">Заголовок запитання</label>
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

        <label className="auth-label mt-5" htmlFor="q-discipline">Дисципліна</label>
        <input
          id="q-discipline"
          list="discipline-options"
          value={discipline}
          onChange={(event) => setDiscipline(event.target.value)}
          required
          maxLength={100}
          placeholder="Наприклад, Програмування"
          className="auth-input-box"
        />
        <datalist id="discipline-options">
          {disciplineOptions.map((item) => <option key={item} value={item} />)}
        </datalist>
        <p className="mt-1 text-[10px] text-[#9aa5b5]">
          {disciplineHint || "Вибери зі списку або введи нову — її буде створено автоматично."}
        </p>

        <label className="auth-label mt-5" htmlFor="q-body">Детальний опис</label>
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

        <label className="auth-label mt-5" htmlFor="q-tag">Теги</label>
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
              onClick={() => setTags((current) => current.filter((item) => item !== tag))}
              className="inline-flex items-center gap-1 rounded-md bg-[#f0efff] px-2 py-1 text-[10px] text-[#5145e5]"
            >
              {tag}<X size={11} />
            </button>
          ))}
        </div>

        {error && (
          <p role="status" className="mt-4 text-xs text-[#5145e5]">
            {error}{" "}
            {needLogin && (
              <Link href="/login?callbackUrl=/ask" className="font-semibold underline">
                Увійти →
              </Link>
            )}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5145e5] px-5 py-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={14} /> {loading ? "Перевіряємо запитання…" : "Опублікувати запитання"}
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
