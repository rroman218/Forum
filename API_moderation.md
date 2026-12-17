## Модерація (ручна перевірка)

Ендпоінти доступні лише користувачам з роллю `moderator` або `admin`
(інакше `403`). Роль задається в таблиці `users`, колонка `role`.

### `GET /moderation/access` 🔒
Чи є поточний користувач модератором (доступний будь-якому авторизованому).
Потрібен frontend, щоб показати чергу або повідомлення «немає доступу».
```json
{ "moderator": true }
```

### `GET /moderation/stats` 🔒🛡
Лічильники для сторінки «Модерація»:
```json
{ "pending": 0, "approved": 48, "needs_review": 12, "rejected": 3 }
```
Рахуються запитання, відповіді та коментарі разом.

### `GET /moderation/queue` 🔒🛡
Черга на ручну перевірку: запитання, відповіді й коментарі зі статусом `needs_review`,
старіші першими.

`?status=rejected` показує відхилені AI (щоб виправити помилку AI).

```json
[
  {
    "target_type": "question",
    "target_id": 2,
    "question_id": 2,
    "title": "Чим LEFT JOIN відрізняється від INNER JOIN?",
    "body": "...",
    "author_name": "Рома",
    "created_at": "...",
    "request_id": 1,
    "reason": "AI сумнівається",
    "confidence": 0.4
  }
]
```
Для `target_type: "answer"` або `"comment"` поле `title` — заголовок запитання, до якого належить запис.

### `PATCH /moderation/:type/:id` 🔒🛡
Ручне рішення. `:type` — `question`, `answer` або `comment`; `:id` — `target_id` з черги.

```json
{ "verdict": "approved" }
```
`verdict`: `approved` або `rejected`. Відповідь `200`:
```json
{ "ok": true, "target_type": "question", "target_id": 2, "moderation_status": "approved" }
```
Помилки: `400` (невалідний verdict), `403` (не модератор), `404` (тип чи id не знайдено).

### `GET /moderation/:type/:id`
Результат останньої перевірки (для бейджа на сторінці запитання). Токен не потрібен.
Якщо перевірок не було — `null`.

```json
{
  "verdict": "needs_review",
  "reason": "AI сумнівається",
  "confidence": 0.4,
  "manual_verdict": "approved",
  "final_verdict": "approved",
  "created_at": "..."
}
```
`final_verdict` — підсумок: рішення модератора, якщо воно є, інакше рішення AI.