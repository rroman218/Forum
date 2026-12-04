import Link from "next/link";
export default function TermsPage() {
    return(
    <main className="min-h-screen bg-[#f7f9fc] px-5 py-10 text-[#26344d]">
        <article className="mx-auto max-w-3xl rounded-xl border border-[#e6ebf3] bg-white p-7 sm:p-10">
            <Link href="/" className="text-xs font-semibold text-[#5145e5]">← StudentQ&A
            </Link>
            <h1 className="mt-5 text-2xl font-bold">Умови користування
            </h1>
            <p className="mt-2 text-xs text-[#8794a9]">Правила участі у студентській спільноті.
            </p>
            <div className="mt-7 space-y-5 text-sm leading-6 text-[#68758b]">
                <section>
                    <h2 className="font-bold text-[#26344d]">1. Загальні положення
                    </h2>
                    <p>Використовуючи StudentQ&A, ви погоджуєтеся дотримуватися цих правил та поважати інших учасників спільноти.
                    </p>
                </section>
                <section>
                    <h2 className="font-bold text-[#26344d]">2. Поведінка учасників
                    </h2>
                    <p>Публікуйте матеріали, що стосуються навчання. Заборонені образи, переслідування, спам, незаконний контент та розголошення чужих персональних даних.
                    </p>
                </section>
                <section>
                    <h2 className="font-bold text-[#26344d]">3. Відповідальність за контент
                    </h2>
                    <p>Автор відповідає за зміст власних публікацій. Не публікуйте матеріали, на які не маєте прав.
                    </p>
                </section>
                <section>
                    <h2 className="font-bold text-[#26344d]">4. Модерація
                    </h2>
                    <p>Адміністрація може приховувати контент, що порушує правила, та обмежувати доступ до сервісу у разі зловживань.
                    </p>
                </section>
                <section>
                    <h2 className="font-bold text-[#26344d]">5. Зміни умов
                    </h2>
                    <p>Умови можуть оновлюватися. Актуальна версія публікується на цій сторінці.
                    </p>
                </section>
            </div>
        </article>
    </main>
    )
}
