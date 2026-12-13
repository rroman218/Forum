"use client";

import { useState } from "react";

export default function AcceptAnswerButton({ answerId }: { answerId: number }) {
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setAccepted((value) => !value)}
        className="rounded-md border border-[#e5e2ff] px-3 py-1.5 text-[10px] font-medium text-[#5145e5]"
      >
        {accepted ? "Позначено найкращою" : "Позначити найкращою"}
      </button>
      <span className="sr-only">ID відповіді: {answerId}</span>
    </div>
  );
}
