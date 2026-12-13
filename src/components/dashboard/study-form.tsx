"use client";

import { useState, useTransition } from "react";
import { addStudySession, updateStudySession } from "@/app/study-actions";
import { STUDY_LIMITS, type StudyValues } from "@/lib/study-fields";

const inputClass =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";

// edit이 있으면 그 회차를 수정하는 폼(바로 열림), 없으면 '+ 회의 기록' 버튼으로 열리는 작성 폼.
// 새 기록은 다음 회차 번호와 날짜(다음 스터디일 또는 오늘)를 미리 채운다.
export function StudyForm({
  edit,
  defaults,
  onClose,
}: {
  edit?: { id: number; values: StudyValues };
  defaults?: { round: number; date: string };
  onClose?: () => void;
}) {
  const fresh = (): StudyValues => ({
    round: String(defaults?.round ?? 1),
    date: defaults?.date ?? "",
    attendees: "",
    discussion: "",
    decisions: "",
    todos: "",
  });
  const [open, setOpen] = useState(!!edit);
  const [values, setValues] = useState<StudyValues>(edit?.values ?? fresh());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = (k: keyof StudyValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));
  const complete = values.round.trim() && values.date && values.discussion.trim();

  function close() {
    setOpen(false);
    setError(null);
    onClose?.();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!complete) return;
    setError(null);
    startTransition(async () => {
      const result = edit ? await updateStudySession(edit.id, values) : await addStudySession(values);
      if (result.ok) {
        if (!edit) setNotice(`${values.round}회차 기록을 저장했어요.`);
        close();
      } else {
        setError(result.error ?? "저장하지 못했어요.");
      }
    });
  }

  if (!open) {
    return (
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            setValues(fresh());
            setOpen(true);
            setNotice(null);
          }}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          + 회의 기록
        </button>
        {notice && (
          <p role="status" className="text-sm text-stone-500">
            {notice}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mb-5 space-y-3 rounded-xl bg-brand-50/60 p-4 text-sm">
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="font-medium text-stone-700">회차</span>
          <input
            type="number"
            min={1}
            max={999}
            required
            value={values.round}
            onChange={set("round")}
            disabled={pending}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-medium text-stone-700">날짜</span>
          <input
            type="date"
            required
            value={values.date}
            onChange={set("date")}
            disabled={pending}
            className={inputClass}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="font-medium text-stone-700">참석자 (선택)</span>
        <input
          value={values.attendees}
          onChange={set("attendees")}
          maxLength={STUDY_LIMITS.attendees}
          placeholder="예: 김OO, 이OO, 박OO"
          disabled={pending}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-medium text-stone-700">논의 내용</span>
        <textarea
          value={values.discussion}
          onChange={set("discussion")}
          maxLength={STUDY_LIMITS.discussion}
          rows={5}
          placeholder="이번 회차에 다룬 주제와 나눈 이야기"
          disabled={pending}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-medium text-stone-700">결정 사항 (선택)</span>
        <textarea
          value={values.decisions}
          onChange={set("decisions")}
          maxLength={STUDY_LIMITS.decisions}
          rows={3}
          placeholder="예: 다음 회차는 학교자치 현안을 다룬다"
          disabled={pending}
          className={inputClass}
        />
      </label>
      <label className="block space-y-1">
        <span className="font-medium text-stone-700">다음까지 할 일 (한 줄에 하나, 선택)</span>
        <textarea
          value={values.todos}
          onChange={set("todos")}
          rows={3}
          placeholder={"현안 1개 정리하기\n기출 논술 1편 써 오기"}
          disabled={pending}
          className={inputClass}
        />
      </label>
      {edit && (
        <p className="text-stone-500">할 일 문구를 그대로 두면 체크한 상태가 유지돼요.</p>
      )}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={close}
          className="rounded-lg border border-stone-300 px-4 py-2 text-stone-600 hover:bg-stone-50"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={!complete || pending}
          className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
        >
          {pending ? "저장 중…" : edit ? "수정 저장" : "저장"}
        </button>
      </div>
    </form>
  );
}
