CREATE TABLE IF NOT EXISTS "study_sessions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "study_sessions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"round" integer NOT NULL,
	"date" date NOT NULL,
	"attendees" text DEFAULT '' NOT NULL,
	"discussion" text NOT NULL,
	"decisions" text DEFAULT '' NOT NULL,
	"todos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notion_page_id" text,
	"notion_url" text,
	"notion_saved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
