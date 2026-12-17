import PageHeading from "../components/PageHeading";
import Link from "next/link";
import { QuestionCard, ApiQuestion, demoQuestions } from "../components/QuestionFeed";
import { BookOpen, MessageCircle, Plus, TrendingUp, Users } from "lucide-react";
import { api } from "../lib/api";

export default async function HomePage() {
  let questions: ApiQuestion[] = [];
  try {
    questions = await api<ApiQuestion[]>("/questions");
  } catch {
    questions = demoQuestions;
  }

  let disciplines: { discipline: string; count: number }[] = [];
  try {
    disciplines = await api<{ discipline: string; count: number }[]>("/disciplines");
  } catch {
    const counts = new Map<string, number>();
    for (const question of questions) {
      counts.set(question.discipline, (counts.get(question.discipline) ?? 0) + 1);
    }
    disciplines = [...counts].map(([discipline, count]) => ({ discipline, count }));
  }

  return (
    <>
      <PageHeading title="Навчальна площа" subtitle="Став запитання, коментуй та розвивайся разом зі спільнотою." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<MessageCircle size={17} />} label="Запитань у стрічці" value={String(questions.length)} />
        <Stat icon={<Users size={17} />} label="Активних студентів" value="2840" />
        <Stat icon={<TrendingUp size={17} />} label="Коментарів" value={String(questions.reduce((total, question) => total + (question.comments_count ?? 0), 0))} />
      </div>

      <div className="mt-5 rounded-xl border border-[#e7e4ff] bg-[#f8efff] p-5 sm:flex sm:items-center sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6559d7]">Твоя спільнота знань</span>
          <h2 className="mt-1 text-[17px] font-bold text-[#2e3155]">Маєш запитання? Не тримай його в собі.</h2>
          <p className="mt-1 text-[11px] text-[#7778a3]">Отримай пояснення від студентів, які вже розібралися.</p>
        </div>
        <Link href="/ask" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#5145e5] px-4 py-2.5 text-[11px] font-semibold text-white sm:mt-0">
          <Plus size={14} />Створити запитання
        </Link>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-bold">Останні запитання</h2>
          <p className="mt-1 text-[10px] text-[#98a3b3]">Актуальні обговорення студентської спільноти</p>
        </div>
        <Link href="/search" className="text-[11px] font-semibold text-[#5145e5]">Усі запитання →</Link>
      </div>

      <div className="mt-3 grid gap-3">
        {questions.map((question) => (
          <QuestionCard key={question.id} q={question} />
        ))}
      </div>

      <div className="mt-7">
        <h2 className="mb-3 text-[15px] font-bold">Навчальні дисципліни</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {disciplines.map((item) => (
            <Link key={item.discipline} href="/topics" className="rounded-xl border border-[#e8edf4] bg-white p-4 hover:border-[#d8d3ff]">
              <BookOpen className="text-[#5145e5]" size={20} />
              <p className="mt-2 text-xs font-semibold">{item.discipline}</p>
              <p className="mt-1 text-[10px] text-[#96a1b2]">{item.count} запитань</p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#e8edf4] bg-white p-4">
      <div className="flex items-center gap-2 text-[#6257df]">
        {icon}
        <span className="text-[10px] text-[#8995a8]">{label}</span>
      </div>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </div>
  );
}
