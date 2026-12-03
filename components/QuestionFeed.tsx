import Link from "next/link";
import { MessageCircle, Eye, ArrowUp, CheckCircle2 } from "lucide-react";

export type ApiQuestion = {
  id: number;
  title: string;
  body: string;
  discipline: string;
  tags: string[];
  score: number;
  author_id: number;
  author_name: string;
  answers_count: number;
  moderation_status: string;
  created_at: string;
  updated_at?: string;
};

export const demoQuestions: ApiQuestion[] = [
  { id: 1, title: "Як правильно працює асинхронність у JavaScript?", body: "Намагаюся розібратися з event loop, microtasks та macrotasks. Можете пояснити на простому прикладі, у якому порядку виконається код?", discipline: "Програмування", tags: ["JavaScript", "Асинхронність"], score: 14, author_id: 1, author_name: "Марія Коваленко", answers_count: 8, moderation_status: "approved", created_at: "2026-12-03T12:00:00.000Z" },
  { id: 2, title: "Як об'єднати декілька DataFrame у Pandas?", body: "Є три таблиці з однаковою структурою. Потрібно об'єднати їх в одну та прибрати дублікати. Який метод краще використати?", discipline: "Програмування", tags: ["Python", "Pandas"], score: 9, author_id: 2, author_name: "Олександр Бойко", answers_count: 5, moderation_status: "approved", created_at: "2026-12-03T11:35:00.000Z" },
  { id: 3, title: "Різниця між вказівником та посиланням у C++", body: "Підкажіть, у яких випадках краще використовувати pointer, а коли reference? Цікавлять практичні приклади.", discipline: "Програмування", tags: ["C++", "Основи"], score: 21, author_id: 3, author_name: "Андрій Мельник", answers_count: 12, moderation_status: "approved", created_at: "2026-12-03T10:00:00.000Z" },
  { id: 4, title: "Поясніть різницю між INNER JOIN та LEFT JOIN", body: "Потрібно зрозуміти, як саме змінюється результат запиту, якщо в одній таблиці немає відповідного запису.", discipline: "Бази даних", tags: ["SQL", "Бази даних"], score: 6, author_id: 4, author_name: "Ірина Савчук", answers_count: 3, moderation_status: "approved", created_at: "2026-12-03T09:00:00.000Z" },
];

export function QuestionCard({ q }: { q: ApiQuestion }) {
  const initials = q.author_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <article className="rounded-xl border border-[#e8edf4] bg-white p-5 transition hover:border-[#d8d3ff]">
      <div className="flex gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eeecff] text-[11px] font-bold text-[#5145e5]">{initials}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#96a1b2]"><Link href={`/users/${q.author_id}`} className="font-semibold text-[#58657b] hover:text-[#5145e5]">{q.author_name}</Link><span>·</span><span>{new Date(q.created_at).toLocaleString("uk-UA")}</span></div>
          <Link href={`/questions/${q.id}`} className="mt-2 block text-[14px] font-semibold leading-5 text-[#26334c] hover:text-[#5145e5]">{q.title}</Link>
          <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-[#7b879b]">{q.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">{q.tags.map((tag) => <Link key={tag} href={`/tags/${encodeURIComponent(tag.toLowerCase())}`} className="rounded-md bg-[#f2f3f9] px-2 py-1 text-[10px] text-[#68758c] hover:bg-[#eeecff] hover:text-[#5145e5]">{tag}</Link>)}</div>
          <div className="mt-4 flex items-center gap-4 border-t border-[#f0f2f6] pt-3 text-[10px] text-[#98a3b3]"><span className="inline-flex items-center gap-1"><ArrowUp size={13}/>{q.score} голосів</span><span className="inline-flex items-center gap-1"><MessageCircle size={13}/>{q.answers_count} відповідей</span><span className="inline-flex items-center gap-1"><Eye size={13}/>{q.answers_count * 17 + 20} переглядів</span></div>
        </div>
      </div>
    </article>
  );
}

export const demoAnswers = [
  {
    id: 1,
    body: "JavaScript спочатку виконує синхронний код. Потім обробляє microtasks (наприклад, Promise.then), а вже після цього переходить до наступної macrotask (наприклад, setTimeout).",
    author_id: 2,
    author_name: "Олександр Бойко",
    is_accepted: true,
    created_at: "2026-12-03T12:10:00.000Z",
  },
];

export function getQuestion(id: string) {
  const question = demoQuestions.find((item) => String(item.id) === id);

  if (!question) return undefined;

  return {
    ...question,
    answers: question.id === 1 ? demoAnswers : [],
  };
}
