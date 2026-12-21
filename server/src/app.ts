import express from 'express';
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

export default app;
