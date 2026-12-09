import { sql } from 'drizzle-orm';
import { bigserial, boolean, check, index, pgTable, text, timestamp, unique, varchar } from 'drizzle-orm/pg-core';

// 改表只改這裡，然後 `pnpm db:generate` 產生 migration，啟動 server 時會自動套用
export const ShortUrls = pgTable(
    's_short_urls',
    {
        // ponytail: mode 'number' 讓 id 能直接 JSON 化，超過 2^53 筆才需要改 'bigint'
        id: bigserial('id', { mode: 'number' }).primaryKey(),
        shortCode: varchar('short_code', { length: 20 }).notNull(),
        targetUrl: text('target_url').notNull(),
        expiresAt: timestamp('expires_at', { withTimezone: true }),
        isActive: boolean('is_active').notNull().default(true),
        createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [
        unique('uq_s_short_urls_short_code').on(t.shortCode),
        check('chk_s_short_urls_code_not_blank', sql`btrim(${t.shortCode}) <> ''`),
        index('idx_s_short_urls_active_expires')
            .on(t.expiresAt)
            .where(sql`${t.isActive} = TRUE AND ${t.expiresAt} IS NOT NULL`),
    ],
);
