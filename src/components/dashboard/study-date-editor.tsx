"use client";

import { useActionState, useState } from "react";
import { updateNextStudyDate, type ExamDateState } from "@/app/actions";

export function StudyDateEditor({ studyDate }: { studyDate: string | null }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ExamDateState, FormData>(
    async (prev, formData) => {
      const result = await updateNextStudyDate(prev, formData);
      if (result.ok) setOpen(false);
      return result;
    },
    { ok: false },
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-brand-200 px-2.5 py-1 text-xs text-brand-700 hover:bg-brand-50 focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        {studyDate ? "스터디일 수정" : "스터디일 설정"}
      </button>
    );
  }

  return (
    <form action={formAction} className="w-full space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          name="nextStudyDate"
          required
          defaultValue={studyDate ?? ""}
          aria-label="다음 스터디일"
          className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
        {studyDate && (
          <button
            type="submit"
            formNoValidate
            name="clear"
            value="1"
            disabled={pending}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed"
          >
            지우기
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-50"
        >
          취소
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
