import { afterEach, describe, expect, test, vi } from 'vitest';
import { redis } from '../src/redis.js';
import { localDb } from '../src/config.js';
import { db, pool } from '../src/db.js';
import request from 'supertest';
import pg from 'pg';
import app from '../src/app.js';

afterEach(() => {
    vi.restoreAllMocks(); // 測完恢復 console.error，不影響其他測試
});

describe('資料庫連線穩定測試', () => {
    test('DB 閒置連線被切斷', async () => {
        // 1. 記下一條 pool 連線的 pid，還回去讓它閒置
        const client = await pool.connect();
        const { rows } = await client.query('SELECT pg_backend_pid() AS pid').finally(() => client.release());

        // 2. 用 pool 以外的連線切斷它
        const admin = new pg.Client(localDb);
        await admin.connect();
        const killed = await admin.query('SELECT pg_terminate_backend($1) AS ok', [rows[0].pid]).finally(() => admin.end());
        expect(killed.rows[0].ok).toBe(true);

        // 3. 等 pool 收到斷線通知
        await new Promise((resolve) => setTimeout(resolve, 200));

        // 4. 下一個請求要能立刻正常查詢 DB
        const start = performance.now();
        const res = await request(app).get('/notExist');
        const ms = performance.now() - start;

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('不存在此網站');
        expect(ms).toBeLessThan(500);
    });

    test('DB 逾時', async () => {
        const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {});

        await db.transaction(async (tx) => {
            await tx.execute('LOCK TABLE s_short_urls IN ACCESS EXCLUSIVE MODE;');

            // 1. 用 app 發 GET /notExist 並計時
            const start = performance.now();
            const res = await request(app).get('/notExist');
            const ms = performance.now() - start;

            // 2. 檢查狀態碼和時間
            expect(res.status).toBe(500);
            expect(res.body.error).toBe('伺服器錯誤');
            expect(errorLog.mock.calls[0]?.[0].cause.message).toBe('Query read timeout');
            expect(ms).toBeGreaterThan(4500); // 太快代表不是逾時造成的
            expect(ms).toBeLessThan(6000); // 太慢代表 query_timeout 沒作用
        });
    }, 10_000);

    test('Redis 斷線', async () => {
        // 1. 製造故障：重新載入一份 app，讓它連到不存在的 Redis
        vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6399');
        vi.resetModules();
        const { default: offlineApp } = await import('../src/app.js');
        const offline = await import('../src/redis.js');
        const { pool } = await import('../src/db.js');
        offline.connectRedis().catch(() => {}); // 不要 await，它永遠連不上

        try {
            // 2. 發請求並計時（用 offlineApp，不是 app）
            const start = performance.now();
            const res = await request(offlineApp).post('/api/shortUrl').send({ url: 'https://example.com' });
            const ms = performance.now() - start;

            // 3. 檢查狀態碼和時間
            expect(res.status).toBe(200);
            expect(offline.redis.isReady).toBe(false); // 確認真的沒連上 Redis
            expect(ms).toBeLessThan(500);
        } finally {
            offline.redis.destroy();
            await pool.end();
            vi.unstubAllEnvs();
        }
    });

    test('Redis 不回應', async () => {
        // 1. 製造故障：Redis 暫停 1 秒，時間到會自己恢復
        await redis.sendCommand(['CLIENT', 'PAUSE', '1000', 'WRITE']);

        // 2. 發請求並計時
        const start = performance.now();
        const res = await request(app).post('/api/shortUrl').send({ url: 'https://example.com' });
        const ms = performance.now() - start;

        // 3. 檢查：有放行，而且是等到 500ms 上限才放行
        expect(res.status).toBe(200);
        expect(ms).toBeGreaterThan(400); // 太快代表 Redis 根本沒被暫停
        expect(ms).toBeLessThan(1000); // 太慢代表 500ms 上限沒作用
    });
});
