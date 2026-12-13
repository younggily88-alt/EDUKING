"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setStudyTodoDone } from "@/app/study-actions";
import type { StudyTodo } from "@/db/schema";

// 할 일 체크리스트. 누르면 바로 체크되고, 저장에 실패하면 원래대로 돌아간다.
export function StudyTodos({ sessionId, todos }: { sessionId: number; todos: StudyTodo[] }) {
  const [optimistic, setOptimistic] = useOptimistic(
    todos,
    (state, change: { index: number; done: boolean }) =>
      state.map((t, i) => (i === change.index ? { ...t, done: change.done } : t)),
  );
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (todos.length === 0) return null;
  const doneCount = optimistic.filter((t) => t.done).length;

  function toggle(index: number, done: boolean) {
    setError(null);
    startTransition(async () => {
      setOptimistic({ index, done });
      const r = await setStudyTodoDone(sessionId, index, todos[index].text, done);
      if (!r.ok) setError(r.error ?? "저장하지 못했어요.");
    });
  }

  return (
    <div>
      <p className="mb-1 font-medium text-stone-700">
        다음까지 할 일{" "}
        <span className="text-xs font-normal text-stone-500">
          {doneCount}/{optimistic.length}
        </span>
      </p>
      <ul className="space-y-1">
        {optimistic.map((t, i) => (
          <li key={`${i}-${t.text}`}>
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={t.done}
                onChange={(e) => toggle(i, e.target.checked)}
                className="mt-0.5 size-4 accent-brand-600"
              />
              <span className={t.done ? "text-stone-400 line-through" : "text-stone-700"}>
                {t.text}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
