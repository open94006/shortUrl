import { Router } from 'express';
import { createShortUrl, findTargetUrl, parseSafeHttpUrl } from './shortUrl.service.js';
import { redis, REDIS_PREFIX } from './redis.js';

export const shortUrlRouter = Router();

const EXPIRE_SEC = 60; // 過期秒數
const RATE_LIMIT = 10; // 每分鐘每個 IP

shortUrlRouter.post('/api/shortUrl', async (req, res) => {
    const ip = req.ip;
    if (ip) {
        const key = `${REDIS_PREFIX}ip:${ip}`;
        const [count] = await redis.multi().incr(key).expire(key, EXPIRE_SEC, 'NX').exec();
        if (Number(count) > RATE_LIMIT) {
            res.status(429).json({ error: '請求太頻繁，請稍後再試' });
            return;
        }
    }

    const url = req.body?.url;
    const parsedUrl = parseSafeHttpUrl(url);

    if (!parsedUrl) {
        res.status(400).json({ error: 'url 格式錯誤' });
        return;
    }

    if (parsedUrl.length >= 2048) {
        res.status(400).json({ error: 'url 長度過長' });
        return;
    }

    const code = await createShortUrl(url);
    if (!code) {
        res.status(500).json({ error: '短碼產生失敗，請重試' });
        return;
    }
    res.json({ new_url: code });
});

shortUrlRouter.get('/:code', async (req, res) => {
    const targetUrl = await findTargetUrl(req.params.code);
    if (!targetUrl) {
        res.status(404).json({ error: '不存在此網站' });
        return;
    }
    res.redirect(302, targetUrl);
});
