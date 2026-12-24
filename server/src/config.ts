const localEnvKeys = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const productionEnvKeys = ['UPSTASH_REDIS_DOMAIN', 'UPSTASH_REDIS_TOKEN', 'NEON_DB_URL', 'CORS_ORIGIN'];

// 所有環境變數集中在這裡讀，其他檔案只 import config
export const isProd = process.env.NODE_ENV === 'production';
export const PORT = Number(process.env.PORT ?? 5100);
export const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5175';

export const checkEnvKeys = () => {
    const empty_keys = [];
    for (const key of isProd ? productionEnvKeys : localEnvKeys) {
        if (!process.env[key]) empty_keys.push(key);
    }

    if (empty_keys.length > 0) {
        console.error(`缺少環境變數: ${empty_keys.join(', ')}`);
        process.exit(1);
    }
};

// 本機 Postgres；production 改用 NEON_DB_URL
export const localDb = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
};

export const NEON_DB_URL = process.env.NEON_DB_URL;

export const REDIS_URL = isProd ? `rediss://default:${process.env.UPSTASH_REDIS_TOKEN}@${process.env.UPSTASH_REDIS_DOMAIN}.upstash.io:6379` : process.env.REDIS_URL || 'redis://127.0.0.1:6379';
