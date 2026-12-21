import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { pool } from '../src/db.js';
import { closeRedis, connectRedis, redis, REDIS_PREFIX } from '../src/redis.js';

async function deleteKeysByPrefix(prefix: string): Promise<number> {
    let deletedCount = 0;

    for await (const keys of redis.scanIterator({ MATCH: `${prefix}*`, COUNT: 500 })) {
        if (keys.length === 0) {
            continue;
        }

        deletedCount += await redis.unlink(keys);
    }

    return deletedCount;
}

// beforeAll：在所有測試開始之前執行
beforeAll(async () => {
    // 1. 連 Redis
    if (process.env.DB_NAME !== 'shortUrlDBTest') throw new Error('不是測試資料庫，停止執行');
    await connectRedis();
});

// beforeEach：在每個測試開始之前執行
beforeEach(async () => {
    // 2. 清空 s_short_urls
    // 3. 刪掉所有 shortUrl:* 的 key
    await pool.query('TRUNCATE TABLE s_short_urls;');
    await deleteKeysByPrefix(REDIS_PREFIX);
});

// afterAll：在所有測試結束之後執行
afterAll(async () => {
    // 4. 關 Redis 和 pool
    await Promise.all([closeRedis(), pool.end()]);
});

// afterEach：在每個測試結束之後執行
afterEach(async () => {});
