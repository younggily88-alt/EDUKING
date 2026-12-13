"use server";

import { getAllowedUserId } from "@/lib/access";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { quickLinks } from "@/db/schema";

export type LinkResult = { ok: boolean; error?: string };

const MAX_TITLE = 40;
const MAX_LINKS = 20;

// http(s) 주소만 받는다 (javascript: 같은 주소로 엉뚱한 동작을 하지 않도록).
function validate(title: unknown, url: unknown): { error: string } | { title: string; url: string } {
  const t = String(title ?? "").trim();
  const u = String(url ?? "").trim();
  if (!t) return { error: "이름을 입력해 주세요." };
  if (t.length > MAX_TITLE) return { error: `이름은 ${MAX_TITLE}자 이내로 입력해 주세요.` };
  let parsed: URL;
  try {
    parsed = new URL(u);
  } catch {
    return { error: "주소를 https://로 시작하는 전체 주소로 입력해 주세요." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { error: "http(s) 주소만 등록할 수 있어요." };
  }
  if (u.length > 2000) return { error: "주소가 너무 길어요." };
  return { title: t, url: parsed.toString() };
}

export async function addQuickLink(title: string, url: string): Promise<LinkResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  const v = validate(title, url);
  if ("error" in v) return { ok: false, error: v.error };
  try {
    const existing = await db.select({ id: quickLinks.id }).from(quickLinks);
    if (existing.length >= MAX_LINKS) {
      return { ok: false, error: `바로가기는 ${MAX_LINKS}개까지 등록할 수 있어요.` };
    }
    await db.insert(quickLinks).values(v);
  } catch (error) {
    console.error("[addQuickLink] 실패", error);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateQuickLink(id: number, title: string, url: string): Promise<LinkResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  const v = validate(title, url);
  if ("error" in v) return { ok: false, error: v.error };
  try {
    await db.update(quickLinks).set(v).where(eq(quickLinks.id, Number(id)));
  } catch (error) {
    console.error("[updateQuickLink] 실패", error);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteQuickLink(id: number): Promise<LinkResult> {
  if (!(await getAllowedUserId())) return { ok: false, error: "로그인이 필요해요." };
  try {
    await db.delete(quickLinks).where(eq(quickLinks.id, Number(id)));
  } catch (error) {
    console.error("[deleteQuickLink] 실패", error);
    return { ok: false, error: "삭제하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
