CREATE TABLE IF NOT EXISTS "study_plans" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "study_plans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_plans_date_unique" UNIQUE("date")
);
--> statement-breakpoint
INSERT INTO "study_plans" ("date") SELECT "next_study_date" FROM "app_settings" WHERE "next_study_date" IS NOT NULL ON CONFLICT ("date") DO NOTHING;
