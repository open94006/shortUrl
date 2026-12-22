import express, { ErrorRequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { CORS_ORIGIN, isProd } from './config.js';
import { shortUrlRouter } from './shortUrl.routes.js';

const app = express();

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

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    const status = err?.status >= 400 && err?.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    if (res.headersSent) return next(err);
    res.status(status).json({ error: status === 500 ? '伺服器錯誤' : '請求格式錯誤' });
};
app.use(errorHandler);

export default app;
