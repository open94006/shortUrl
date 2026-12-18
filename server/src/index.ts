import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { checkEnvKeys, CORS_ORIGIN, isProd, PORT } from './config.js';
import { checkConnection, pool } from './db.js';
import { closeRedis, connectRedis } from './redis.js';
import { runMigrations } from './migration.js';
import { shortUrlRouter } from './shortUrl.routes.js';

const app = express();

checkEnvKeys();
if (isProd) app.set('trust proxy', 1);

app.use(helmet({ frameguard: { action: 'deny' } }));
app.use(
    cors({
        origin: CORS_ORIGIN,
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true, // 允許攜帶 cookie
    }),
);
app.use(express.json());
app.use(shortUrlRouter);

// 先確保 DB 與 schema 就緒再開 port，避免請求打到還沒 migrate 的表
await connectRedis();
if (await checkConnection()) await runMigrations();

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
