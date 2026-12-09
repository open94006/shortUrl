// 所有環境變數集中在這裡讀，其他檔案只 import config
export const isProd = process.env.NODE_ENV === 'production';

export const PORT = 5100;
export const CORS_ORIGIN = 'http://localhost:5175';

// 本機 Postgres；production 改用 NEON_DB_URL
export const localDb = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
};

export const NEON_DB_URL = process.env.NEON_DB_URL;

export const REDIS_URL = isProd ? `rediss://default:${process.env.UPSTASH_REDIS_TOKEN}@${process.env.UPSTASH_REDIS_DOMAIN}.upstash.io:6379` : 'redis://127.0.0.1:6379';
