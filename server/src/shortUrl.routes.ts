import { Router } from 'express';
import { createShortUrl, findTargetUrl, parseSafeHttpUrl } from './shortUrl.service.js';
import { redis, REDIS_PREFIX } from './redis.js';

export const shortUrlRouter = Router();

const EXPIRE_SEC = 60; // 過期秒數
const RATE_LIMIT = 10; // 每分鐘每個 IP
const REDIS_TIMEOUT_MS = 500; // Redis 查詢限時

async function isRateLimited(ip?: string): Promise<boolean> {
    if (!ip) {
        console.info('[rateLimit] 限流檢查通知: 未取得來源 IP');
        return false;
    }

    let timer: NodeJS.Timeout | undefined;
    const key = `${REDIS_PREFIX}ip:${ip}`;

    try {
        const result = await Promise.race([
            redis.multi().incr(key).expire(key, EXPIRE_SEC, 'NX').exec(),
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error('查詢逾時')), REDIS_TIMEOUT_MS);
            }),
        ]);

        return Number(result[0]) > RATE_LIMIT;
    } catch (err) {
        console.error('[redis] 限流檢查錯誤，已放行:', err instanceof Error ? err.message : err);
        return false;
    } finally {
        clearTimeout(timer);
    }
}

shortUrlRouter.post('/api/shortUrl', async (req, res) => {
    if (await isRateLimited(req.ip)) {
        res.status(429).json({ error: '請求太頻繁，請稍後再試' });
        return;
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
