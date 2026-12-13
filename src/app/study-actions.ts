"use server";

import { getAllowedUserId } from "@/lib/access";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { studySessions, type StudyTodo } from "@/db/schema";
import { NotionError, saveStudyToNotion } from "@/lib/notion";
import { STUDY_LIMITS, splitTodoLines, type StudyValues } from "@/lib/study-fields";

export type StudyResult = { ok: boolean; error?: string; url?: string };

type Cleaned = {
  round: number;
  date: string;
  attendees: string;
  discussion: string;
  decisions: string;
  todoTexts: string[];
};

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// 화면 검증과 별개로 서버에서 다시 검증한다.
function validate(input: unknown): { error: string } | { values: Cleaned } {
  const v = (input ?? {}) as Partial<Record<keyof StudyValues, unknown>>;
  const str = (k: keyof StudyValues) => String(v[k] ?? "").trim();

  const round = Number(str("round"));
  if (!Number.isInteger(round) || round < 1 || round > 999) {
    return { error: "회차는 1~999 사이 숫자로 입력해 주세요." };
  }
  const date = str("date");
  if (!isRealDate(date)) return { error: "스터디 날짜를 올바르게 입력해 주세요." };

  const attendees = str("attendees");
  const discussion = str("discussion");
  const decisions = str("decisions");
  if (!discussion) return { error: "'논의 내용'을 입력해 주세요." };
  if (attendees.length > STUDY_LIMITS.attendees) {
    return { error: `참석자는 ${STUDY_LIMITS.attendees}자 이내로 입력해 주세요.` };
  }
  if (discussion.length > STUDY_LIMITS.discussion) {
    return { error: `논의 내용은 ${STUDY_LIMITS.discussion}자 이내로 입력해 주세요.` };
  }
  if (decisions.length > STUDY_LIMITS.decisions) {
    return { error: `결정 사항은 ${STUDY_LIMITS.decisions}자 이내로 입력해 주세요.` };
  }

  const todoTexts = splitTodoLines(str("todos"));
  if (todoTexts.length > STUDY_LIMITS.todoCount) {
    return { error: `할 일은 ${STUDY_LIMITS.todoCount}개까지 적을 수 있어요.` };
  }
  if (todoTexts.some((t) => t.length > STUDY_LIMITS.todo)) {
    return { error: `할 일 한 줄은 ${STUDY_LIMITS.todo}자 이내로 적어 주세요.` };
  }

  return { values: { round, date, attendees, discussion, decisions, todoTexts } };
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/studies");
}

const failed = (where: string, error: unknown): StudyResult => {
  console.error(`[${where}] 실패`, error);
  return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
};

export async function addStudySession(values: StudyValues): Promise<StudyResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  const v = validate(values);
  if ("error" in v) return { ok: false, error: v.error };

  const { todoTexts, ...rest } = v.values;
  try {
    await db.insert(studySessions).values({
      ...rest,
      todos: todoTexts.map((text) => ({ text, done: false })),
    });
  } catch (error) {
    return failed("addStudySession", error);
  }
  refresh();
  return { ok: true };
}

// 수정할 때 같은 문구의 할 일은 체크 상태를 그대로 둔다.
export async function updateStudySession(id: number, values: StudyValues): Promise<StudyResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  const v = validate(values);
  if ("error" in v) return { ok: false, error: v.error };

  try {
    const [row] = await db
      .select({ todos: studySessions.todos })
      .from(studySessions)
      .where(eq(studySessions.id, Number(id)));
    if (!row) return { ok: false, error: "스터디 기록을 찾을 수 없어요." };

    const doneTexts = new Set(row.todos.filter((t) => t.done).map((t) => t.text));
    const { todoTexts, ...rest } = v.values;
    await db
      .update(studySessions)
      .set({
        ...rest,
        todos: todoTexts.map((text) => ({ text, done: doneTexts.has(text) })),
      })
      .where(eq(studySessions.id, Number(id)));
  } catch (error) {
    return failed("updateStudySession", error);
  }
  refresh();
  return { ok: true };
}

export async function deleteStudySession(id: number): Promise<StudyResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  try {
    await db.delete(studySessions).where(eq(studySessions.id, Number(id)));
  } catch (error) {
    console.error("[deleteStudySession] 실패", error);
    return { ok: false, error: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  refresh();
  return { ok: true };
}

// 할 일 하나의 체크 상태를 바꾼다. 화면이 오래돼 순서가 바뀌었을 수 있으니 문구도 맞춰 본다.
export async function setStudyTodoDone(
  id: number,
  index: number,
  text: string,
  done: boolean,
): Promise<StudyResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  try {
    const [row] = await db
      .select({ todos: studySessions.todos })
      .from(studySessions)
      .where(eq(studySessions.id, Number(id)));
    if (!row) return { ok: false, error: "스터디 기록을 찾을 수 없어요." };

    const todos: StudyTodo[] = row.todos.map((t) => ({ ...t }));
    const i = todos[index]?.text === text ? index : todos.findIndex((t) => t.text === text);
    if (i < 0) return { ok: false, error: "할 일이 바뀌었어요. 화면을 새로고침해 주세요." };
    todos[i].done = Boolean(done);

    await db.update(studySessions).set({ todos }).where(eq(studySessions.id, Number(id)));
  } catch (error) {
    return failed("setStudyTodoDone", error);
  }
  refresh();
  return { ok: true };
}

// 스터디 기록을 Notion 데이터베이스에 저장한다. 이미 저장했으면 같은 페이지를 갱신한다.
export async function saveStudySessionToNotion(id: number): Promise<StudyResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };

  const [row] = await db.select().from(studySessions).where(eq(studySessions.id, Number(id)));
  if (!row) return { ok: false, error: "스터디 기록을 찾을 수 없어요." };

  let saved;
  try {
    saved = await saveStudyToNotion(row, row.notionPageId);
  } catch (error) {
    if (error instanceof NotionError) return { ok: false, error: error.message };
    console.error("[saveStudySessionToNotion] 실패", error);
    return { ok: false, error: "Notion 저장 중 오류가 발생했어요." };
  }

  try {
    await db
      .update(studySessions)
      .set({ notionPageId: saved.pageId, notionUrl: saved.url, notionSavedAt: new Date() })
      .where(eq(studySessions.id, row.id));
  } catch (error) {
    console.error("[saveStudySessionToNotion] 기록 실패", error);
    return { ok: true, url: saved.url, error: "Notion에는 저장했지만 앱에 기록하지 못했어요." };
  }
  refresh();
  return { ok: true, url: saved.url };
}
