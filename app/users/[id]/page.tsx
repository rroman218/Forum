import PageHeading from "../../../components/PageHeading";
import { QuestionCard, demoQuestions } from "../../../components/QuestionFeed";

const names: Record<string, string> = { "1": "Марія Коваленко", "2": "Олександр Бойко", "3": "Андрій Мельник", "4": "Ірина Савчук" };
export default async function PublicUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const name = names[id] || "Демо-користувач";
  const questions = demoQuestions.filter((question) => question.author_id === Number(id));
  return(
  <>

    <PageHeading title={`Профіль: ${name}`} subtitle="Публічна активність учасника спільноти." />
    <section className="rounded-xl border border-[#e8edf4] bg-white p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#eeecff] text-xl font-bold text-[#5145e5]">{name.slice(0, 1)}
        </div>
        <div>
          <h2 className="text-lg font-bold">{name}
          </h2>
          <p className="mt-1 text-[10px] text-[#8995a8]">Демонстраційний профіль
          </p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">{[{ n: questions.length, label: "Запитань" }, { n: id === "2" ? 1 : 0, label: "Відповідей" }, { n: id === "2" ? 1 : 0, label: "Найкращих відповідей" }].map((item) =>
        <div key={item.label} className="rounded-lg bg-[#f8f9fc] p-3">
          <p className="text-xl font-bold">{item.n}
          </p>
          <p className="text-[10px] text-[#8995a8]">{item.label}
          </p>
        </div>)}
      </div>
    </section>
    <h3 className="mb-3 mt-6 text-sm font-bold">Запитання користувача
    </h3>
    <div className="grid gap-3">{questions.length ? questions.map((question) =>
      <QuestionCard key={question.id} q={question} />) :
      <p className="rounded-xl bg-white p-6 text-xs text-[#8995a8]">Запитань поки немає.
      </p>}
    </div>
  </>
  )
}
