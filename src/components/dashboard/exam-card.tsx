import {
  WEEKDAY_LABELS,
  buildMonth,
  daysUntil,
  formatDotted,
} from "@/lib/date";
import type { DashboardData } from "@/lib/dashboard-data";
import { ExamDateEditor } from "./exam-date-editor";
import { StudyDateEditor } from "./study-date-editor";
import { Card, LoadError } from "./ui";

function ddayLabel(diff: number) {
  if (diff === 0) return "D-DAY";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}

export function ExamCard({
  today,
  examDate,
  nextStudyDate,
}: {
  today: string;
  examDate: DashboardData["examDate"];
  nextStudyDate: DashboardData["nextStudyDate"];
}) {
  const { year, month, cells } = buildMonth(today);
  const todayDay = Number(today.slice(8));
  const exam = examDate.data;
  const examInMonth =
    exam && exam.startsWith(`${year}-${String(month).padStart(2, "0")}`)
      ? Number(exam.slice(8))
      : null;
  const study = nextStudyDate.data;
  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const studyInMonth =
    study && study.startsWith(monthPrefix) ? Number(study.slice(8)) : null;

  return (
    <Card
      title="시험일 D-day"
      action={<ExamDateEditor examDate={exam} />}
    >
      {examDate.failed ? (
        <LoadError />
      ) : (
        <div className="mb-4 text-center">
          {exam ? (
            <>
              <p className="text-4xl font-bold text-brand-700">
                {ddayLabel(daysUntil(exam, today))}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                시험일 {formatDotted(exam)}
              </p>
            </>
          ) : (
            <p className="py-2 text-sm text-stone-500">
              시험일이 아직 설정되지 않았어요.
            </p>
          )}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2">
        {nextStudyDate.failed ? (
          <span className="text-sm text-red-600">
            스터디일을 불러오지 못했어요.
          </span>
        ) : study ? (
          <span className="text-sm text-stone-700">
            다음 스터디{" "}
            <strong className="font-semibold text-amber-700">
              {formatDotted(study)} ({ddayLabel(daysUntil(study, today))})
            </strong>
          </span>
        ) : (
          <span className="text-sm text-stone-500">
            다음 스터디일이 없어요.
          </span>
        )}
        {!nextStudyDate.failed && <StudyDateEditor studyDate={study} />}
      </div>

      <p className="mb-2 text-center text-sm font-medium text-stone-700">
        {year}년 {month}월
      </p>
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
          const isExam = day === examInMonth;
          const isStudy = day === studyInMonth;
          const isToday = day === todayDay;
          const col = i % 7;
          const tone = isExam
            ? "bg-brand-600 font-semibold text-white"
            : isStudy
              ? "bg-amber-400 font-semibold text-white"
              : isToday
                ? "bg-brand-100 font-semibold text-brand-700"
                : col === 0
                  ? "text-red-500"
                  : col === 6
                    ? "text-blue-500"
                    : "text-stone-700";
          return (
            <span
              key={day}
              className={`mx-auto flex size-8 items-center justify-center rounded-full ${tone}`}
              aria-label={
                isExam
                  ? `${day}일 시험일`
                  : isStudy
                    ? `${day}일 스터디`
                    : isToday
                      ? `${day}일 오늘`
                      : undefined
              }
            >
              {day}
            </span>
          );
        })}
      </div>
    </Card>
  );
}
