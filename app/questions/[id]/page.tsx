import PageHeading from "../../../components/PageHeading";
import Link from "next/link";
import { notFound } from "next/navigation";
import QuestionComments from "../../../components/QuestionComments";
import AnswerForm from "../../../components/AnswerForm";
import AcceptAnswerButton from "../../../components/AcceptAnswerButton";
import ModerationBadge from "../../../components/ModerationBadge";
import { getQuestion } from "../../../components/QuestionFeed";
import { api } from "../../../lib/api";
import { ArrowUp, Eye, MessageSquareText } from "lucide-react";

export default async function QuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let question: any = null;
  try {
    question = await api<any>(`/questions/${id}`);
  } catch {
    question = getQuestion(id);
  }
  if (!question) notFound();
  return (
    <>
      <PageHeading title="Запитання" subtitle="Обговорення у студентській спільноті" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="space-y-4">
          <article className="rounded-xl border border-[#e8edf4] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#96a1b2]">
              <Link href={`/users/${question.author_id}`} className="font-semibold text-[#58657b] hover:text-[#5145e5]">{question.author_name}
              </Link>
              <span>·
              </span>{new Date(question.created_at).toLocaleString("uk-UA")}<ModerationBadge type="question" id={question.id} />
            </div>
            <h2 className="mt-3 text-lg font-bold leading-7">{question.title}
            </h2>
            <p className="mt-4 whitespace-pre-wrap text-xs leading-6 text-[#65738a]">{question.body}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">{question.tags.map((tag: string) =>
              <Link key={tag} href={`/tags/${encodeURIComponent(tag.toLowerCase())}`} className="rounded-md bg-[#f2f3f9] px-2.5 py-1.5 text-[10px] text-[#68758c]">{tag}
              </Link>)}
            </div>
            <div className="mt-5 flex gap-5 border-t border-[#f0f2f6] pt-4 text-[10px] text-[#98a3b3]">
              <span className="flex items-center gap-1">
                <ArrowUp size={14} />{question.score} голосів
              </span>
              <span className="flex items-center gap-1">
                <MessageSquareText size={14} />{question.comments_count} коментарів
              </span>
              <span className="flex items-center gap-1">
                <Eye size={14} />{question.views} переглядів
              </span>
            </div>
          </article>
          <QuestionComments questionId={question.id} comments={question.comments ?? []} />
          <section className="rounded-xl border border-[#e8edf4] bg-white p-5">
            <h3 className="text-sm font-bold">Відповіді ({question.answers?.length ?? 0})</h3>
            <div className="mt-4 space-y-3">
              {(question.answers ?? []).map((answer: any) => (
                <article key={answer.id} className="rounded-lg border border-[#edf0f5] p-4">
                  <div className="text-[10px] text-[#8d99aa]">
                    <Link href={`/users/${answer.author_id}`} className="font-semibold text-[#58657b] hover:text-[#5145e5]">
                      {answer.author_name}
                    </Link>
                    <span> · {new Date(answer.created_at).toLocaleString("uk-UA")}</span>
                    <ModerationBadge type="answer" id={answer.id} />
                    {answer.is_accepted && <span className="ml-2 font-semibold text-[#1e7a46]">Найкраща відповідь</span>}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#65738a]">{answer.body}</p>
                  <AcceptAnswerButton answerId={answer.id} isAccepted={answer.is_accepted} />
                </article>
              ))}
              {(!question.answers || question.answers.length === 0) && (
                <p className="text-xs text-[#8995a8]">Відповідей ще немає.</p>
              )}
            </div>
            <AnswerForm questionId={question.id} />
          </section>
        </div>
        <aside className="h-fit rounded-xl border border-[#e8edf4] bg-white p-4">
          <h3 className="text-xs font-bold">Дисципліна
          </h3>
          <p className="mt-2 text-xs text-[#68758c]">{question.discipline}
          </p>
          <Link href="/search" className="mt-4 block text-[11px] leading-5 text-[#5145e5]">Знайти інші обговорення →
          </Link>
        </aside>
      </div>
    </>
  )
}