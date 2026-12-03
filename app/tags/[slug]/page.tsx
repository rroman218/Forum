import PageHeading from "../../../components/PageHeading";
import Link from "next/link";
import { QuestionCard, demoQuestions } from "../../../components/QuestionFeed";

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tag = decodeURIComponent(slug);
  const questions = demoQuestions.filter((question) => question.tags.some((item) => item.toLowerCase() === tag.toLowerCase()));
  return <>
    <PageHeading title={`Тег: ${tag}`} subtitle="Запитання та обговорення за обраною темою." />
    <div className="mb-4 flex items-center justify-between rounded-xl border border-[#e8e4ff] bg-[#f0efff] p-4"><div><p className="text-xs font-semibold text-[#5145e5]">#{tag}</p><p className="mt-1 text-[10px] text-[#7f7aaa]">Матеріали та запитання спільноти</p></div><Link href="/ask" className="rounded-lg bg-[#5145e5] px-3 py-2 text-[10px] font-semibold text-white">Створити запитання</Link></div>
    <div className="grid gap-3">{questions.length ? questions.map((question) => <QuestionCard key={question.id} q={question} />) : <p className="rounded-xl border border-dashed border-[#dfe4ed] bg-white p-8 text-center text-xs text-[#8995a8]">За цим тегом поки немає запитань.</p>}</div>
  </>;
}
