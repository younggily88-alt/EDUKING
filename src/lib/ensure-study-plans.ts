import { sql } from "drizzle-orm";
import { db } from "@/db";

// 운영 DB에 마이그레이션 0015(study_plans)를 돌리지 않고 배포해도 스터디일이 깨지지 않도록,
// 테이블이 없을 때 한 번만 만들고 예전 app_settings.next_study_date 값을 옮긴다.
// 이미 있으면 아무것도 하지 않으므로(지운 날짜가 다시 살아나지 않음) 여러 번 불러도 안전하다.
// 서버 인스턴스마다 한 번만 확인하고, 실패하면 다음 요청에서 다시 시도한다.
let ready: Promise<void> | null = null;

export function ensureStudyPlansTable(): Promise<void> {
  if (!ready) {
    ready = create().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function create() {
  const found = await db.execute(sql`select to_regclass('public.study_plans') as t`);
  if (found.rows[0]?.t) return;

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "study_plans" (
      "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "study_plans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
      "date" date NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "study_plans_date_unique" UNIQUE("date")
    )`);
  await db.execute(sql`
    INSERT INTO "study_plans" ("date")
    SELECT "next_study_date" FROM "app_settings"
    WHERE "next_study_date" IS NOT NULL
    ON CONFLICT ("date") DO NOTHING`);
  console.log("[study_plans] 테이블이 없어 새로 만들고 예전 스터디일을 옮겼어요.");
}
