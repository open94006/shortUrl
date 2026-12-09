-- 手動加 IF NOT EXISTS：舊的 001 migration 已建過這張表的資料庫（本機、可能還有 Neon）跑這支也不會失敗
CREATE TABLE IF NOT EXISTS "s_short_urls" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"short_code" varchar(20) NOT NULL,
	"target_url" text NOT NULL,
	"expires_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_s_short_urls_short_code" UNIQUE("short_code"),
	CONSTRAINT "chk_s_short_urls_code_not_blank" CHECK (btrim("s_short_urls"."short_code") <> '')
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_s_short_urls_active_expires" ON "s_short_urls" USING btree ("expires_at") WHERE "s_short_urls"."is_active" = TRUE AND "s_short_urls"."expires_at" IS NOT NULL;