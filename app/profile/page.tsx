
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QuestionCard, type ApiQuestion } from "@/components/QuestionFeed";

type User = {
  id: number;
  name: string;
  email: string;
  created_at: string;
};

type Profile = {
  id: number;
  name: string;
  created_at: string;
  questions_count: number;
  answers_count: number;
  accepted_count: number;
  comments_count: number;
  questions: ApiQuestion[];
};

const API = "http://localhost:4000/api";

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          router.push("/login");
          return;
        }

        const meResponse = await fetch(`${API}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!meResponse.ok) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }

        const currentUser: User = await meResponse.json();
        setUser(currentUser);

        const profileResponse = await fetch(
          `${API}/users/${currentUser.id}`
        );

        if (!profileResponse.ok) {
          throw new Error("Не вдалося завантажити профіль");
        }

        const profileData: Profile = await profileResponse.json();

        setProfile(profileData);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Помилка завантаження"
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  if (loading) {
    return <main className="p-8">Завантаження профілю...</main>;
  }

  if (error) {
    return <main className="p-8 text-red-500">{error}</main>;
  }

  if (!user || !profile) {
    return <main className="p-8">Профіль не знайдено</main>;
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="rounded-xl border bg-white p-6">
        <h1 className="text-2xl font-bold text-[#26334c]">
          {profile.name}
        </h1>

        <p className="mt-1 text-sm text-gray-500">{user.email}</p>

        <p className="mt-2 text-xs text-gray-400">
          Зареєстрований:{" "}
          {new Date(profile.created_at).toLocaleDateString("uk-UA")}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
          <div>
            <p className="text-2xl font-bold">{profile.questions_count}</p>
            <p className="text-sm text-gray-500">Запитання</p>
          </div>

          <div>
            <p className="text-2xl font-bold">{profile.answers_count}</p>
            <p className="text-sm text-gray-500">Відповіді</p>
          </div>

          <div>
            <p className="text-2xl font-bold">{profile.accepted_count}</p>
            <p className="text-sm text-gray-500">Прийняті відповіді</p>
          </div>

          <div>
            <p className="text-2xl font-bold">{profile.comments_count}</p>
            <p className="text-sm text-gray-500">Коментарі</p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#26334c]">
          Мої запитання
        </h2>

        {profile.questions.length === 0 ? (
          <p className="rounded-xl border bg-white p-6 text-gray-500">
            Ти ще не створив жодного запитання.
          </p>
        ) : (
          profile.questions.map((question) => (
            <QuestionCard key={question.id} q={question} />
          ))
        )}
      </section>
    </main>
  );
}
