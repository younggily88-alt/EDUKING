"use client";

import { useState } from "react";
import { WEEKDAY_LABELS, buildMonth } from "@/lib/date";

const pad = (n: number) => String(n).padStart(2, "0");

// 이번 달을 기준으로 앞뒤 달로 넘겨 볼 수 있는 달력.
// 시험일(초록) · 다음 스터디일(진한 주황) · 그 뒤 예정 스터디(주황 테두리) ·
// 지난 스터디(연한 주황 + 회차) · 오늘(연한 초록)을 표시한다.
export function ExamCalendar({
  today,
  examDate,
  nextStudyDate,
  plannedDates,
  studyDates,
}: {
  today: string;
  examDate: string | null;
  nextStudyDate: string | null;
  plannedDates: string[];
  studyDates: { date: string; round: number }[];
}) {
  const [offset, setOffset] = useState(0);
  const [baseYear, baseMonth] = today.split("-").map(Number);
  const shifted = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
  const { year, month, cells } = buildMonth(
    `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-01`,
  );
  const prefix = `${year}-${pad(month)}-`;
  const iso = (day: number) => `${prefix}${pad(day)}`;

  // 같은 날 회차가 여러 개면 모두 보여 준다.
  const pastRounds = new Map<string, number[]>();
  for (const s of studyDates) {
    if (!s.date.startsWith(prefix)) continue;
    pastRounds.set(s.date, [...(pastRounds.get(s.date) ?? []), s.round]);
  }
  const planned = new Set(plannedDates.filter((d) => d >= today));
  const hasStudyThisMonth =
    pastRounds.size > 0 || [...planned].some((d) => d.startsWith(prefix));

  const navBtn =
    "flex size-7 items-center justify-center rounded-md text-stone-500 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500";

  return (
    <div>
      <div className="mb-2 flex items-center justify-center gap-2">
        <button type="button" onClick={() => setOffset((o) => o - 1)} aria-label="이전 달" className={navBtn}>
          ‹
        </button>
        <p className="min-w-24 text-center text-sm font-medium text-stone-700">
          {year}년 {month}월
        </p>
        <button type="button" onClick={() => setOffset((o) => o + 1)} aria-label="다음 달" className={navBtn}>
          ›
        </button>
        {offset !== 0 && (
          <button
            type="button"
            onClick={() => setOffset(0)}
            className="rounded-md px-1.5 py-0.5 text-xs text-brand-600 hover:bg-brand-50"
          >
            이번 달
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
        {WEEKDAY_LABELS.map((w, i) => (
          <span
            key={w}
            className={`pb-1 text-xs ${i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-stone-500"}`}
          >
            {w}
          </span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`blank-${i}`} />;
          const date = iso(day);
          const isExam = date === examDate;
          const isNextStudy = date === nextStudyDate;
          const isPlanned = !isNextStudy && planned.has(date);
          const rounds = pastRounds.get(date);
          const isToday = date === today;
          const col = i % 7;
          const tone = isExam
            ? "bg-brand-600 font-semibold text-white"
            : isNextStudy
              ? "bg-amber-400 font-semibold text-white"
              : isPlanned
                ? "font-semibold text-amber-700 ring-2 ring-inset ring-amber-400"
                : rounds
                  ? "bg-amber-100 font-medium text-amber-800"
                  : isToday
                    ? "bg-brand-100 font-semibold text-brand-700"
                    : col === 0
                      ? "text-red-500"
                      : col === 6
                        ? "text-blue-500"
                        : "text-stone-700";
          const labels = [
            isExam && "시험일",
            isNextStudy && "다음 스터디",
            isPlanned && "예정 스터디",
            rounds && `${rounds.join("·")}회차 스터디`,
            isToday && "오늘",
          ].filter(Boolean);
          return (
            <span key={day} className="flex flex-col items-center">
              <span
                className={`flex size-8 items-center justify-center rounded-full ${tone} ${
                  isToday && (isExam || isNextStudy || isPlanned || rounds) ? "ring-2 ring-brand-300" : ""
                }`}
                title={labels.length ? labels.join(" · ") : undefined}
                aria-label={labels.length ? `${day}일 ${labels.join(", ")}` : undefined}
              >
                {day}
              </span>
              {rounds && (
                <span className="text-[10px] leading-3 text-amber-700">{rounds.join("·")}회</span>
              )}
            </span>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-stone-500">
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-brand-600" /> 시험일
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-amber-400" /> 다음 스터디
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-full ring-2 ring-inset ring-amber-400" /> 예정 스터디
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2.5 rounded-full bg-amber-100 ring-1 ring-amber-300" /> 지난 스터디
        </span>
      </div>
      {!hasStudyThisMonth && studyDates.length + planned.size > 0 && (
        <p className="mt-1 text-center text-xs text-stone-400">이 달에는 스터디가 없어요.</p>
      )}
    </div>
  );
}
