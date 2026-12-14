"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { api } from "../lib/api";

type RegisterResponse = {
  token: string;
  user: { id: number; name: string; email: string; created_at?: string };
};

export default function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError("");

  if (password !== confirmPassword) {
    setError("Паролі не збігаються.");
    return;
  }

  if (!accepted) {
    setError("Потрібно прийняти умови користування.");
    return;
  }

  try {
    await api("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });

    const data = await api<{
      token: string;
      user: { id: number; name: string; email: string };
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    localStorage.setItem("token", data.token);
    localStorage.setItem("studentqa-user", JSON.stringify(data.user));

    window.dispatchEvent(new Event("studentqa-auth-change"));

    router.push("/profile");
    router.refresh();
  } catch (err) {
    setError(err instanceof Error ? err.message : "Помилка реєстрації");
  }
}

  return (
    <>
      <h2 className="text-[24px] font-bold leading-tight tracking-tight">
        Приєднуйся до
        <br />
        студентської спільноти
      </h2>
      <p className="mt-2 text-xs leading-5 text-[#8794a9]">
        Безкоштовно. Достатньо звичайної електронної пошти.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        <div>
          <label htmlFor="register-name" className="auth-label">Ім'я та прізвище</label>
          <input
            id="register-name"
            type="text"
            placeholder="Як до вас звертатися?"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            minLength={2}
            maxLength={50}
            required
            className="auth-input-box"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="auth-label">Електронна пошта</label>
          <div className="auth-input-wrap">
            <Mail size={15} className="shrink-0 text-[#8492a8]" />
            <input
              id="register-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              maxLength={254}
              required
              className="auth-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-password" className="auth-label">Пароль</label>
          <div className="auth-input-wrap">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Мінімум 8 символів"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              className="auth-input"
            />
            <button
              type="button"
              aria-label="Перемкнути видимість пароля"
              onClick={() => setShowPassword((value) => !value)}
              className="text-[#8492a8]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className="mt-1 text-[10px] text-[#8794a9]">
            Щонайменше 8 символів. Не використовуйте простий пароль.
          </p>
        </div>

        <div>
          <label htmlFor="confirm-password" className="auth-label">Підтвердіть пароль</label>
          <div className="auth-input-wrap">
            <input
              id="confirm-password"
              type={showConfirm ? "text" : "password"}
              placeholder="Повторіть пароль"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              className="auth-input"
            />
            <button
              type="button"
              aria-label="Перемкнути видимість підтвердження пароля"
              onClick={() => setShowConfirm((value) => !value)}
              className="text-[#8492a8]"
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-4 text-[#75839a]">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            className="mt-0.5 shrink-0"
          />
          <span>
            Я погоджуюся з <Link href="/terms" className="text-[#5145e5] underline">Умовами користування</Link> та{" "}
            <Link href="/privacy" className="text-[#5145e5] underline">Політикою конфіденційності</Link>.
          </span>
        </label>

        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="auth-primary-button disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? "Реєстрація..." : "Зареєструватися"}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-[#8794a9]">
        Уже є обліковий запис?{" "}
        <Link href="/login" className="font-medium text-[#5145e5] hover:underline">Увійти</Link>
      </p>
    </>
  );
}
