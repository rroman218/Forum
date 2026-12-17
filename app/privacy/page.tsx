import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fc] px-5 py-10 text-[#26344d]">
      <article className="mx-auto max-w-3xl rounded-xl border border-[#e6ebf3] bg-white p-7 sm:p-10">
        <Link href="/" className="text-xs font-semibold text-[#5145e5]">
          ← StudentQ&A
        </Link>
        <h1 className="mt-5 text-2xl font-bold">Політика конфіденційності</h1>
        <p className="mt-2 text-xs text-[#8794a9]">
          Які дані використовує демонстраційна версія StudentQ&A.
        </p>

        <div className="mt-7 space-y-5 text-sm leading-6 text-[#68758b]">
          <section>
            <h2 className="font-bold text-[#26344d]">1. Дані облікового запису</h2>
            <p>
              У демо-версії ім'я, електронна пошта та пароль зберігаються у
              localStorage браузера. Це не захищене сховище, тому не використовуйте
              реальні паролі чи конфіденційні дані.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-[#26344d]">2. Дані активності</h2>
            <p>
              Створені запитання та коментарі можуть зберігатися у базі даних сервісу.
              Вони не надсилаються на сервер і не синхронізуються між пристроями.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-[#26344d]">3. Використання даних</h2>
            <p>
              Локальні дані використовуються лише для демонстрації інтерфейсу та
              взаємодії з ним у поточному браузері.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-[#26344d]">4. Захист</h2>
            <p>
              Демо-версія не призначена для зберігання персональних або платіжних
              даних. Для реального використання потрібна серверна автентифікація та
              захищене зберігання інформації.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-[#26344d]">5. Контакти</h2>
            <p>
              Звернення щодо конфіденційності можна додати через офіційний канал
              підтримки проєкту.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
