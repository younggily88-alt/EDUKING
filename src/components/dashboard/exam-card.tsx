import { daysUntil, formatDotted } from "@/lib/date";
import type { DashboardData } from "@/lib/dashboard-data";
import { ExamCalendar } from "./exam-calendar";
import { ExamDateEditor } from "./exam-date-editor";
import { StudyPlanEditor } from "./study-plan-editor";
import { Card, LoadError } from "./ui";

function ddayLabel(diff: number) {
  if (diff === 0) return "D-DAY";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}

export function ExamCard({
  today,
  examDate,
  nextStudyDate,
  studyPlans,
  studyDates,
}: {
  today: string;
  examDate: DashboardData["examDate"];
  nextStudyDate: DashboardData["nextStudyDate"];
  studyPlans: DashboardData["studyPlans"];
  studyDates: DashboardData["studyDates"];
}) {
  const exam = examDate.data;
  const study = nextStudyDate.data;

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
        {!nextStudyDate.failed && <StudyPlanEditor today={today} plans={studyPlans.data} />}
      </div>

      <ExamCalendar
        today={today}
        examDate={exam}
        nextStudyDate={study}
        plannedDates={studyPlans.data.map((p) => p.date)}
        studyDates={studyDates.data}
      />
    </Card>
  );
}
