import { checkEnvKeys, PORT } from './config.js';
import { pool } from './db.js';
import { closeRedis, connectRedis } from './redis.js';
import { runMigrations } from './migration.js';
import app from './app.js';

checkEnvKeys();

connectRedis().catch((err) => {
    console.error('[redis] 啟動錯誤:', err instanceof Error ? err.message : err);
});

// 先確保 DB 與 schema 就緒再開 port，避免請求打到還沒 migrate 的表
await runMigrations();

const server = app.listen(PORT, () => {
    console.info(`Server is running at http://localhost:${PORT}`);
    console.info(`Process env is ${process.env.NODE_ENV}`);
});

for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, () => {
        server.close(async () => {
            await Promise.all([closeRedis(), pool.end()]);
            process.exit(0);
        });
    });
}
