"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ModerationBadge from "./ModerationBadge";
import { api } from "../lib/api";

type Comment = {
  id: number;
  body: string;
  author_id: number;
  author_name: string;
  moderation_status: string;
  created_at: string;
};

export default function QuestionComments({
  questionId,
  comments,
}: {
  questionId: number;
  comments: Comment[];
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!localStorage.getItem("token")) {
      setMessage("Щоб залишити коментар, увійди в акаунт.");
      return;
    }

    setLoading(true);
    try {
      const comment = await api<Comment>(`/questions/${questionId}/comments`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setBody("");
      setMessage(
        comment.moderation_status === "needs_review"
          ? "Коментар збережено, він очікує перевірки."
          : "Коментар опубліковано."
      );
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не вдалося зберегти коментар.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-[#e8edf4] bg-white p-5">
      <h3 className="text-sm font-bold">Коментарі ({comments.length})</h3>
      <div className="mt-4 space-y-3">
        {comments.map((comment) => (
          <article key={comment.id} className="rounded-lg border border-[#edf0f5] p-4">
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#8d99aa]">
              <Link href={`/users/${comment.author_id}`} className="font-semibold text-[#58657b] hover:text-[#5145e5]">
                {comment.author_name}
              </Link>
              <span>·</span>
              <span>{new Date(comment.created_at).toLocaleString("uk-UA")}</span>
              <ModerationBadge type="comment" id={comment.id} />
            </div>
            <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#65738a]">{comment.body}</p>
          </article>
        ))}
        {comments.length === 0 && (
          <p className="text-xs text-[#8995a8]">Коментарів ще немає. Будь першим!</p>
        )}
      </div>

      <form onSubmit={submit} className="mt-5 border-t border-[#edf0f5] pt-4">
        <label htmlFor="question-comment" className="auth-label">Твій коментар</label>
        <textarea
          id="question-comment"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          minLength={2}
          maxLength={2000}
          required
          rows={3}
          placeholder="Напиши коментар до запитання..."
          className="w-full rounded-lg border border-[#e4eaf3] p-3 text-xs leading-5 outline-none focus:border-[#6558f5]"
        />
        {message && (
          <p role="status" className="mt-2 text-xs text-[#5145e5]">
            {message}{" "}
            {message.startsWith("Щоб залишити") && (
              <Link href="/login" className="font-semibold underline">Увійти →</Link>
            )}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="mt-3 rounded-lg bg-[#5145e5] px-4 py-2.5 text-[11px] font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Зберігаємо…" : "Додати коментар"}
        </button>
      </form>
    </section>
  );
}
