import pg from 'pg';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from './db.js';
import { isProd, localDb } from './config.js';

// 資料庫不存在時，先連到預設的 postgres 庫把它建起來（只在本機；production 的 Neon 庫已存在）
async function ensureDatabase() {
    if (isProd) return;

    const dbName = localDb.database!;
    const admin = new pg.Client({ ...localDb, database: 'postgres' });
    await admin.connect();
    try {
        const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
        if (rowCount === 0) {
            // CREATE DATABASE 不能用 $1 參數，也不能在交易裡執行；用 escapeIdentifier 保留大小寫並防注入
            await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(dbName)}`);
            console.info(`🆕 已建立資料庫：${dbName}`);
        }
    } finally {
        await admin.end();
    }
}

// migration 檔由 `drizzle-kit generate` 從 schema.ts 產生到 server/drizzle/；
// 執行紀錄寫在 drizzle.__drizzle_migrations，全部在同一個交易裡跑，失敗就整批回滾
export async function runMigrations() {
    try {
        await ensureDatabase();
        await migrate(db, { migrationsFolder: 'drizzle' }); // 相對於 cwd，dev 和 start 都在 server/ 下執行
        console.info('✅ migration 完成');
    } catch (error) {
        console.error('❌ migration 失敗：', error instanceof Error ? error.message : error);
        process.exit(1);
    }
}
