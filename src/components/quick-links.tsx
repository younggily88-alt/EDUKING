import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { quickLinks } from "@/db/schema";
import { getAllowedUserId } from "@/lib/access";
import { QuickLinksMenu } from "./quick-links-menu";

// 헤더의 '바로가기' 메뉴. 허용된 사용자에게만 보여 준다.
export async function QuickLinks() {
  await connection();
  if (!(await getAllowedUserId())) return null;
  let links: { id: number; title: string; url: string }[] = [];
  let failed = false;
  try {
    links = await db
      .select({ id: quickLinks.id, title: quickLinks.title, url: quickLinks.url })
      .from(quickLinks)
      .orderBy(asc(quickLinks.id));
  } catch (error) {
    console.error("[QuickLinks] 조회 실패", error);
    failed = true;
  }
  return <QuickLinksMenu links={links} failed={failed} />;
}
