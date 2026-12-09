import { defineConfig } from 'drizzle-kit';
import { config } from 'dotenv';

// drizzle-kit 不吃 --env-file，自己載入；檔案不存在時 dotenv 會略過（production 用系統環境變數）
config({ path: 'env/local.env' });

// 與 config.ts 相同：production 用 Neon 連線字串，本機用 DB_* 變數
// ponytail: 不 import config.ts，它在 import 時就讀 env，會早於上面的 dotenv 載入
export default defineConfig({
    dialect: 'postgresql',
    schema: './src/schema.ts',
    out: './drizzle',
    dbCredentials:
        process.env.NODE_ENV === 'production'
            ? { url: process.env.NEON_DB_URL! }
            : {
                  host: process.env.DB_HOST!,
                  port: Number(process.env.DB_PORT ?? 5432),
                  database: process.env.DB_NAME!,
                  user: process.env.DB_USER,
                  password: process.env.DB_PASSWORD,
                  ssl: false,
              },
});
