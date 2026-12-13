import { connection } from "next/server";
import { assertAllowed } from "@/lib/access";
import { HistoryShell } from "@/components/dashboard/submission-history";
import { StudyBoard } from "@/components/dashboard/study-board";
import { StudyForm } from "@/components/dashboard/study-form";
import { Card, LoadError } from "@/components/dashboard/ui";
import { getAllStudies } from "@/lib/dashboard-data";
import { todayKST } from "@/lib/date";

export const metadata = { title: "스터디 회의 · 교육전문직 준비 도우미" };

async function StudyBoardLoader() {
  await connection(); // 요청마다 최신 DB 데이터를 조회
  await assertAllowed();
  const { data, failed } = await getAllStudies();
  const nextRound = data.reduce((m, s) => Math.max(m, s.round), 0) + 1;

  return (
    <Card
      title="스터디 회의"
      action={<span className="text-sm text-stone-500">총 {data.length}회차</span>}
    >
      <StudyForm defaults={{ round: nextRound, date: todayKST() }} />
      {failed ? <LoadError /> : <StudyBoard studies={data} />}
    </Card>
  );
}

export default function StudiesPage() {
  return (
    <HistoryShell>
      <StudyBoardLoader />
    </HistoryShell>
  );
}
