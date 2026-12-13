"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, GraduationCap, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-5 py-10 text-[#1e2b45]">
      <div className="w-full max-w-[420px]">
        <Link href="/" className="mb-7 flex items-center justify-center gap-2 font-bold">
          <span className="rounded-xl bg-[#5145e5] p-2 text-white">
            <GraduationCap size={22} />
          </span>
          Student<span className="text-[#5145e5]">Q&A</span>
        </Link>

        <div className="rounded-xl border border-[#e6ebf3] bg-white p-7">
          <h1 className="text-xl font-bold">Забули пароль?</h1>
          <p className="mt-2 text-xs leading-5 text-[#8794a9]">
            Вкажіть пошту, пов'язану з акаунтом. Ми підкажемо наступні кроки.
          </p>

          {sent ? (
            <p className="mt-5 rounded-lg bg-[#effaf3] p-3 text-xs text-[#27804d]">
              У демонстраційній версії відновлення пароля не надсилає листів.
              Для цього потрібна серверна частина.
            </p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSent(true);
              }}
              className="mt-5"
            >
              <label className="auth-label" htmlFor="reset-email">
                Електронна пошта
              </label>
              <div className="auth-input-wrap">
                <Mail size={15} className="text-[#8492a8]" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@example.com"
                  className="auth-input"
                />
              </div>
              <button className="auth-primary-button mt-4">
                Надіслати інструкцію
              </button>
            </form>
          )}

          <Link
            href="/login"
            className="mt-5 flex items-center justify-center gap-2 text-xs text-[#5145e5]"
          >
            <ArrowLeft size={14} /> Повернутися до входу
          </Link>
        </div>
      </div>
    </main>
  );
}
