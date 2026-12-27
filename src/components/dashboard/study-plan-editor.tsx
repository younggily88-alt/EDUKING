"use client";

import { useActionState, useState, useTransition } from "react";
import { addStudyPlanDate, deleteStudyPlanDate, type ExamDateState } from "@/app/actions";
import { formatDotted } from "@/lib/date";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const weekday = (iso: string) => WEEKDAYS[new Date(iso).getUTCDay()];

// 스터디 예정일 목록: 날짜를 하나씩 추가하고, 필요 없는 날짜는 지운다 (기존 날짜를 바꾸지 않음).
export function StudyPlanEditor({
  today,
  plans,
}: {
  today: string;
  plans: { id: number; date: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [state, formAction, pending] = useActionState<ExamDateState, FormData>(
    async (prev, formData) => addStudyPlanDate(prev, formData),
    { ok: false },
  );
  const upcoming = plans.filter((p) => p.date >= today);

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-stone-500">
          {upcoming.length > 0 ? `예정된 스터디 ${upcoming.length}회` : "예정된 스터디가 없어요."}
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="rounded-lg border border-brand-200 px-2.5 py-1 text-xs text-brand-700 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {open ? "닫기" : "+ 스터디일 추가"}
        </button>
      </div>

      {open && (
        <div className="space-y-2">
          {/* 저장해도 폼을 열어 둬서 여러 날짜를 연달아 추가할 수 있다. */}
          <form action={formAction} className="flex items-center gap-2">
            <input
              type="date"
              name="studyDate"
              required
              min={today}
              aria-label="추가할 스터디일"
              className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
            >
              {pending ? "추가 중…" : "추가"}
            </button>
          </form>
          {state.error && (
            <p role="alert" className="text-sm text-red-600">
              {state.error}
            </p>
          )}

          {upcoming.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {upcoming.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-1 rounded-full bg-white py-0.5 pl-2.5 pr-1 text-xs text-amber-800 ring-1 ring-amber-200"
                >
                  {formatDotted(p.date).slice(5)} ({weekday(p.date)})
                  <button
                    type="button"
                    disabled={deleting}
                    aria-label={`${formatDotted(p.date)} 스터디일 삭제`}
                    onClick={() => {
                      setDeleteError(null);
                      startDelete(async () => {
                        const r = await deleteStudyPlanDate(p.id);
                        if (!r.ok) setDeleteError(r.error ?? "삭제하지 못했어요.");
                      });
                    }}
                    className="flex size-4 items-center justify-center rounded-full text-amber-600 hover:bg-amber-100 hover:text-red-600 disabled:opacity-40"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {deleteError && (
            <p role="alert" className="text-sm text-red-600">
              {deleteError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
