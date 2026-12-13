"use client";

import { useState } from "react";
import { EmptyState } from "./ui";
import { StudyItem, type StudyRow } from "./study-item";

// 전체 스터디 게시판: 회차·참석자·내용·할 일 검색
export function StudyBoard({ studies }: { studies: StudyRow[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = studies.filter(
    (s) =>
      !q ||
      `${s.round}회차`.includes(q) ||
      [s.attendees, s.discussion, s.decisions, ...s.todos.map((t) => t.text)].some((t) =>
        t.toLowerCase().includes(q),
      ),
  );

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="스터디 기록 검색 (회차·참석자·내용·할 일)"
        aria-label="스터디 기록 검색"
        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
      />
      {filtered.length === 0 ? (
        <EmptyState>
          {studies.length === 0 ? "스터디 기록이 아직 없어요." : "조건에 맞는 기록이 없어요."}
        </EmptyState>
      ) : (
        <>
          {q && (
            <p className="text-sm text-stone-500">
              {studies.length}건 중 {filtered.length}건
            </p>
          )}
          <ul className="space-y-1">
            {filtered.map((s) => (
              <StudyItem key={s.id} s={s} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
