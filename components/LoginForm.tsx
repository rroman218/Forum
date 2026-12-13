"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { api } from "../lib/api";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const data = await api<{ token: string; user: { id: number; name: string; email: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("studentqa-user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("storage"));
      router.push(params.get("callbackUrl") || "/");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Помилка входу");
    }
  }

  return (
    <>
      <h2 className="text-[25px] font-bold tracking-tight">З поверненням!</h2>
      <p className="mt-1 text-xs text-[#8794a9]">
        Увійдіть, щоб продовжити навчатися разом.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="login-email" className="auth-label">
            Електронна пошта
          </label>
          <div className="auth-input-wrap">
            <Mail size={15} className="shrink-0 text-[#8492a8]" />
            <input
              id="login-email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              className="auth-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="auth-label">
            Пароль
          </label>
          <div className="auth-input-wrap">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              maxLength={72}
              className="auth-input"
            />
            <button
              type="button"
              aria-label={showPassword ? "Приховати пароль" : "Показати пароль"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
              className="text-[#8492a8] hover:text-[#5145e5]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-[#75839a]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            Запам'ятати мене
          </label>
          <Link href="/forgot-password" className="text-[#5145e5] hover:underline">
            Забули пароль?
          </Link>
        </div>

        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}

        <button type="submit" className="auth-primary-button">
          Увійти
        </button>
      </form>

      <div className="mt-4 text-center text-xs text-[#8794a9]">
        Ще не маєте облікового запису?
      </div>
      <Link href="/register" className="auth-secondary-button mt-3">
        Зареєструватися
      </Link>
    </>
  );
}
