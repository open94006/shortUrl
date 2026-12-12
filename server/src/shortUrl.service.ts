import { and, eq, gt, isNull, or, sql } from 'drizzle-orm';
import { db } from './db.js';
import { ShortUrls } from './schema.js';
import { makeCode } from './makeCode.js';

const MAX_ATTEMPTS = 5;

export function parseSafeHttpUrl(targetUrl: string): string | null {
    if (typeof targetUrl !== 'string' || !URL.canParse(targetUrl)) {
        return null;
    }

    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
    }

    return targetUrl;
}

// 回傳新短碼；連續撞碼 MAX_ATTEMPTS 次回 null
export async function createShortUrl(targetUrl: string): Promise<string | null> {
    // short_code 撞 unique 時 DO NOTHING 回 0 row，換一組 code 重試
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const [row] = await db.insert(ShortUrls).values({ shortCode: makeCode(), targetUrl }).onConflictDoNothing({ target: ShortUrls.shortCode }).returning({ shortCode: ShortUrls.shortCode });

        if (row) return row.shortCode;
    }
    return null;
}

export async function findTargetUrl(code: string): Promise<string | null> {
    const [row] = await db
        .select({ targetUrl: ShortUrls.targetUrl })
        .from(ShortUrls)
        .where(and(eq(ShortUrls.shortCode, code), eq(ShortUrls.isActive, true), or(isNull(ShortUrls.expiresAt), gt(ShortUrls.expiresAt, sql`NOW()`))))
        .limit(1);
    return row?.targetUrl ?? null;
}
