"use server";

import { getAllowedUserId } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings, goalLogs, goals, studyPlans } from "@/db/schema";
import { todayKST } from "@/lib/date";
import { ensureStudyPlansTable } from "@/lib/ensure-study-plans";

export type ExamDateState = { ok: boolean; error?: string };
export type GoalResult = { ok: boolean; error?: string };

const MAX_TITLE = 100;
const MAX_COUNT = 99;

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// 시험일 저장 (app_settings 단일 행 upsert). 서버에서 로그인·날짜 형식을 다시 검증한다.
export async function updateExamDate(
  _prev: ExamDateState,
  formData: FormData,
): Promise<ExamDateState> {
  const userId = await getAllowedUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };

  const examDate = String(formData.get("examDate") ?? "").trim();
  if (!isRealDate(examDate)) {
    return { ok: false, error: "올바른 날짜를 입력해 주세요." };
  }

  try {
    await db
      .insert(appSettings)
      .values({ id: 1, examDate })
      .onConflictDoUpdate({ target: appSettings.id, set: { examDate } });
  } catch (error) {
    console.error("[updateExamDate] 저장 실패", error);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/");
  return { ok: true };
}

// 스터디 예정일 추가. 같은 날짜가 이미 있으면 그대로 둔다.
export async function addStudyPlanDate(
  _prev: ExamDateState,
  formData: FormData,
): Promise<ExamDateState> {
  const userId = await getAllowedUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };

  const date = String(formData.get("studyDate") ?? "").trim();
  if (!isRealDate(date)) {
    return { ok: false, error: "올바른 날짜를 입력해 주세요." };
  }

  try {
    await ensureStudyPlansTable();
    const existing = await db.select({ id: studyPlans.id }).from(studyPlans);
    if (existing.length >= 100) {
      return { ok: false, error: "스터디일은 100개까지 등록할 수 있어요. 지난 날짜를 지워 주세요." };
    }
    await db.insert(studyPlans).values({ date }).onConflictDoNothing();
  } catch (error) {
    console.error("[addStudyPlanDate] 저장 실패", error);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function deleteStudyPlanDate(id: number): Promise<ExamDateState> {
  const userId = await getAllowedUserId();
  if (!userId) return { ok: false, error: "로그인이 필요해요." };
  try {
    await ensureStudyPlansTable();
    await db.delete(studyPlans).where(eq(studyPlans.id, Number(id)));
  } catch (error) {
    console.error("[deleteStudyPlanDate] 실패", error);
    return { ok: false, error: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/");
  return { ok: true };
}

// 빈 문자열/null → null(제한 없음), 그 외에는 실제 존재하는 날짜여야 한다.
function normalizeDate(value: string | null | undefined): string | null | false {
  const v = (value ?? "").trim();
  if (!v) return null;
  return isRealDate(v) ? v : false;
}

const AUTO_TYPES = ["assignment", "revision", "issue"] as const;

function validateGoal(
  title: string,
  targetCount: number,
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  autoType: string | null | undefined,
): { error: string } | { start: string | null; end: string | null; auto: string | null } {
  if (!title.trim()) return { error: "목표 내용을 입력해 주세요." };
  if (title.trim().length > MAX_TITLE) {
    return { error: `목표는 ${MAX_TITLE}자 이내로 입력해 주세요.` };
  }
  if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > MAX_COUNT) {
    return { error: `목표량은 1~${MAX_COUNT} 사이의 정수여야 해요.` };
  }
  const start = normalizeDate(startDate);
  const end = normalizeDate(endDate);
  if (start === false || end === false) {
    return { error: "올바른 날짜를 입력해 주세요." };
  }
  if (start && end && start > end) {
    return { error: "종료일은 시작일보다 같거나 늦어야 해요." };
  }
  const auto = autoType ? String(autoType) : null;
  if (auto !== null && !(AUTO_TYPES as readonly string[]).includes(auto)) {
    return { error: "알 수 없는 집계 방식이에요." };
  }
  return { start, end, auto };
}

async function requireUser() {
  const userId = await getAllowedUserId();
  return userId;
}

// 목표 추가: 언제든 설정 가능하며 저장 즉시 대시보드에 반영된다.
// 시작일·종료일이 모두 비면 매일 반복, 있으면 해당 기간(포함)에만 나타난다.
export async function addGoal(
  title: string,
  targetCount: number,
  startDate: string | null,
  endDate: string | null,
  autoType: string | null = null,
): Promise<GoalResult> {
  if (!(await requireUser())) return { ok: false, error: "로그인이 필요해요." };
  const v = validateGoal(String(title), Number(targetCount), startDate, endDate, autoType);
  if ("error" in v) return { ok: false, error: v.error };

  try {
    await db.insert(goals).values({
      autoType: v.auto,
      title: String(title).trim(),
      targetCount: Number(targetCount),
      startDate: v.start,
      endDate: v.end,
    });
  } catch (e) {
    console.error("[addGoal] 저장 실패", e);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/");
  return { ok: true };
}

// 목표 수정 (내용·목표량·기간)
export async function updateGoal(
  id: number,
  title: string,
  targetCount: number,
  startDate: string | null,
  endDate: string | null,
  autoType: string | null = null,
): Promise<GoalResult> {
  if (!(await requireUser())) return { ok: false, error: "로그인이 필요해요." };
  const v = validateGoal(String(title), Number(targetCount), startDate, endDate, autoType);
  if ("error" in v) return { ok: false, error: v.error };

  try {
    await db
      .update(goals)
      .set({
        autoType: v.auto,
        title: String(title).trim(),
        targetCount: Number(targetCount),
        startDate: v.start,
        endDate: v.end,
      })
      .where(eq(goals.id, Number(id)));
  } catch (e) {
    console.error("[updateGoal] 저장 실패", e);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/");
  return { ok: true };
}

// 목표 삭제 = 보관(비활성화). 과거 달성 기록은 남긴다.
export async function archiveGoal(id: number): Promise<GoalResult> {
  if (!(await requireUser())) return { ok: false, error: "로그인이 필요해요." };
  try {
    await db
      .update(goals)
      .set({ isActive: false })
      .where(eq(goals.id, Number(id)));
  } catch (e) {
    console.error("[archiveGoal] 실패", e);
    return { ok: false, error: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/");
  return { ok: true };
}

// 오늘 진행도 기록 (목표 × 날짜당 1행 upsert). 0 ~ 목표량 범위로 제한.
export async function setGoalProgress(
  id: number,
  progress: number,
): Promise<GoalResult> {
  if (!(await requireUser())) return { ok: false, error: "로그인이 필요해요." };
  const goalId = Number(id);
  if (!Number.isInteger(goalId) || !Number.isInteger(Number(progress))) {
    return { ok: false, error: "잘못된 요청이에요." };
  }

  try {
    const [goal] = await db
      .select({ targetCount: goals.targetCount, autoType: goals.autoType })
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.isActive, true)));
    if (!goal) return { ok: false, error: "목표를 찾을 수 없어요." };
    if (goal.autoType) {
      return { ok: false, error: "자동 집계 목표는 직접 바꿀 수 없어요." };
    }

    const value = Math.min(Math.max(Number(progress), 0), goal.targetCount);
    await db
      .insert(goalLogs)
      .values({ goalId, date: todayKST(), progress: value })
      .onConflictDoUpdate({
        target: [goalLogs.goalId, goalLogs.date],
        set: { progress: value },
      });
  } catch (e) {
    console.error("[setGoalProgress] 실패", e);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/");
  return { ok: true };
}
