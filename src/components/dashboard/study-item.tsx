"use client";

import { useState, useTransition } from "react";
import { deleteStudySession, saveStudySessionToNotion } from "@/app/study-actions";
import { formatDotted } from "@/lib/date";
import type { StudySession } from "@/db/schema";
import { StudyForm } from "./study-form";
import { StudyTodos } from "./study-todos";

export type StudyRow = Pick<
  StudySession,
  | "id"
  | "round"
  | "date"
  | "attendees"
  | "discussion"
  | "decisions"
  | "todos"
  | "notionUrl"
  | "notionSavedAt"
>;

const toValues = (s: StudyRow) => ({
  round: String(s.round),
  date: s.date,
  attendees: s.attendees,
  discussion: s.discussion,
  decisions: s.decisions,
  todos: s.todos.map((t) => t.text).join("\n"),
});

// 회차 본문 + Notion 저장/수정/삭제 버튼. 게시판 펼침과 대시보드 카드에서 함께 쓴다.
export function StudyDetail({ s, compact = false }: { s: StudyRow; compact?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.error ?? "처리하지 못했어요.");
    });
  }

  if (editing) {
    return <StudyForm edit={{ id: s.id, values: toValues(s) }} onClose={() => setEditing(false)} />;
  }

  const block = (label: string, value: string) =>
    value ? (
      <div>
        <p className="font-medium text-brand-700">{label}</p>
        <p
          className={`mt-0.5 whitespace-pre-wrap leading-relaxed text-stone-700 ${compact ? "line-clamp-3" : ""}`}
        >
          {value}
        </p>
      </div>
    ) : null;

  return (
    <div className="space-y-3 text-sm">
      {compact ? (
        block("결정 사항", s.decisions || s.discussion)
      ) : (
        <>
          {block("참석자", s.attendees)}
          {block("논의 내용", s.discussion)}
          {block("결정 사항", s.decisions)}
        </>
      )}
      <StudyTodos sessionId={s.id} todos={s.todos} />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setSaving(true);
            run(async () => {
              try {
                return await saveStudySessionToNotion(s.id);
              } finally {
                setSaving(false);
              }
            });
          }}
          title="Notion 스터디 데이터베이스에 저장합니다. 이미 저장했다면 같은 페이지를 갱신해요."
          className="inline-flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-1.5 text-brand-700 hover:bg-brand-50 disabled:opacity-50"
        >
          {saving && (
            <span
              aria-hidden
              className="size-3.5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent"
            />
          )}
          {saving ? "Notion에 저장 중…" : s.notionSavedAt ? "Notion에 다시 저장" : "Notion에 저장"}
        </button>
        {s.notionUrl && (
          <a
            href={s.notionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-lg px-3 py-1.5 font-medium text-brand-600 hover:text-brand-700"
          >
            Notion에서 열기 ↗
          </a>
        )}
        {!compact && (
          <>
            <button
              type="button"
              disabled={pending}
              onClick={() => setEditing(true)}
              className="rounded-lg border border-brand-200 px-3 py-1.5 text-brand-700 hover:bg-brand-50 disabled:opacity-50"
            >
              수정
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (confirm(`${s.round}회차 기록을 삭제할까요? 되돌릴 수 없어요.`)) {
                  run(() => deleteStudySession(s.id));
                }
              }}
              className="rounded-lg px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              삭제
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

// 게시판 한 줄: 회차·날짜·할 일 진행이 보이고, 펼치면 전체 기록이 나온다.
export function StudyItem({ s }: { s: StudyRow }) {
  const done = s.todos.filter((t) => t.done).length;
  return (
    <li className="rounded-lg hover:bg-brand-50">
      <details>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="font-medium">{s.round}회차</p>
            <p className="line-clamp-1 text-xs text-stone-500">{s.decisions || s.discussion}</p>
          </div>
          <span className="flex shrink-0 items-center gap-2 text-sm text-stone-500">
            {s.todos.length > 0 && (
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                할 일 {done}/{s.todos.length}
              </span>
            )}
            {formatDotted(s.date)}
          </span>
        </summary>
        <div className="px-3 pb-4">
          <StudyDetail s={s} />
        </div>
      </details>
    </li>
  );
}
