import { Router } from 'express';
import { createShortUrl, findTargetUrl } from './shortUrl.service.js';

export const shortUrlRouter = Router();

shortUrlRouter.post('/api/shortUrl', async (req, res) => {
    const url = req.body?.url;
    if (typeof url !== 'string' || !URL.canParse(url)) {
        res.status(400).json({ error: 'url 格式錯誤' });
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
