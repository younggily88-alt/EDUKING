import Link from "next/link";
import { formatDotted } from "@/lib/date";
import type { DashboardData } from "@/lib/dashboard-data";
import { StudyForm } from "./study-form";
import { StudyDetail } from "./study-item";
import { Card, EmptyState, LoadError } from "./ui";

// 대시보드: 가장 최근 회차의 결정 사항과 할 일을 바로 보여 준다. 전체 회차는 /studies 게시판.
export function StudyCard({
  today,
  latest,
  nextStudyDate,
}: {
  today: string;
  latest: DashboardData["latestStudy"];
  nextStudyDate: string | null;
}) {
  const s = latest.data;
  // 다음 스터디일이 오늘이거나 지났으면 그날로, 아직이면 오늘로 미리 채운다.
  const date = nextStudyDate && nextStudyDate <= today ? nextStudyDate : today;
  const defaults = { round: (s?.round ?? 0) + 1, date };

  return (
    <Card
      title="스터디 회의"
      action={
        <Link
          href="/studies"
          className="text-sm font-medium text-brand-600 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          전체 회차 보기 →
        </Link>
      }
    >
      <StudyForm defaults={defaults} />
      {latest.failed ? (
        <LoadError />
      ) : s ? (
        <div className="space-y-3">
          <p className="text-sm text-stone-500">
            지난 스터디 ·{" "}
            <span className="font-semibold text-stone-800">{s.round}회차</span> ·{" "}
            {formatDotted(s.date)}
          </p>
          <StudyDetail key={s.id} s={s} compact />
        </div>
      ) : (
        <EmptyState>스터디 기록이 아직 없어요. &apos;+ 회의 기록&apos;으로 첫 회차를 남겨 보세요.</EmptyState>
      )}
    </Card>
  );
}
