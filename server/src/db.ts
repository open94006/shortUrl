import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { isProd, localDb, NEON_DB_URL } from './config.js';

export const pool = new Pool(isProd ? { connectionString: NEON_DB_URL } : localDb);

// drizzle 共用同一個 pool
export const db = drizzle({ client: pool });
