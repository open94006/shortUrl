import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { isProd, localDb, NEON_DB_URL } from './config.js';

export const pool = new Pool({
    ...(isProd ? { connectionString: NEON_DB_URL } : localDb),
    connectionTimeoutMillis: 3000,
    query_timeout: 5000,
    max: 5,
});

pool.on('error', (err) => {
    console.error('[pg] 發生錯誤:', err instanceof Error ? err.message : err);
});

// drizzle 共用同一個 pool
export const db = drizzle({ client: pool });
