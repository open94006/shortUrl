import request from 'supertest';
import { eq } from 'drizzle-orm';
import app from '../src/app.js';
import { db } from '../src/db.js';
import { makeCode } from '../src/makeCode.js';
import { ShortUrls } from '../src/schema.js';
import { beforeEach, test, expect, describe, vi } from 'vitest';

// 包一層 vi.fn：平常執行真的 makeCode，撞碼測試才指定回傳值
vi.mock('../src/makeCode.js', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../src/makeCode.js')>();
    return { makeCode: vi.fn(actual.makeCode) };
});

// 清掉上個測試留下的回傳值與呼叫次數，並恢復成真的 makeCode
beforeEach(() => {
    vi.mocked(makeCode).mockReset();
});

const postUrl = (body?: object) => request(app).post('/api/shortUrl').send(body);

// 產生剛好 length 個字元的合法網址
const urlOfLength = (length: number) => 'https://example.com/'.padEnd(length, 'a');

describe('短網址 vitest 測試', () => {
    test('建立後可以用短碼轉址', async () => {
        const origin_url = 'https://example.com';

        const postResponse = await request(app)
            .post('/api/shortUrl')
            .set({
                'Content-Type': 'application/json',
            })
            .send({
                url: origin_url,
            });

        expect(postResponse.status).toBe(200);

        const new_url = postResponse.body.new_url;
        const getResponse = await request(app).get(`/${new_url}`);

        expect(getResponse.status).toBe(302);
        expect(getResponse.headers.location).toBe(origin_url);
    });
});

describe('POST /api/shortUrl', () => {
    test('合法網址回傳 8 碼短碼，並存進資料庫', async () => {
        const url = 'https://example.com/path?q=1';
        const res = await postUrl({ url });

        expect(res.status).toBe(200);
        expect(res.body.new_url).toMatch(/^[0-9a-zA-Z]{8}$/);

        const rows = await db.select().from(ShortUrls).where(eq(ShortUrls.shortCode, res.body.new_url));
        expect(rows).toHaveLength(1);
        expect(rows[0]?.targetUrl).toBe(url);
    });

    test.each(['javascript:alert(1)', 'data:text/html,hi'])('非 http(s) 協定 %s 回 400', async (url) => {
        const res = await postUrl({ url });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('url 格式錯誤');
    });

    test('網址長度 2047 可以建立', async () => {
        const res = await postUrl({ url: urlOfLength(2047) });

        expect(res.status).toBe(200);
    });

    test('網址長度 2048 回 400', async () => {
        const res = await postUrl({ url: urlOfLength(2048) });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('url 長度過長');
    });

    test.each([
        ['body 是空物件', {}],
        ['沒有 body', undefined],
    ])('缺少 url（%s）回 400', async (_name, body) => {
        const res = await postUrl(body);

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('url 格式錯誤');
    });

    test('同一個 IP 前 10 次請求正常，第 11 次回 429', async () => {
        for (let i = 1; i <= 10; i++) {
            const res = await postUrl({ url: 'https://example.com' });
            expect(res.status, `第 ${i} 次`).toBe(200);
        }

        const res = await postUrl({ url: 'https://example.com' });
        expect(res.status).toBe(429);
        expect(res.body.error).toBe('請求太頻繁，請稍後再試');
    });
});

describe('GET /:code', () => {
    const targetUrl = 'https://example.com/target';
    const ONE_HOUR = 60 * 60 * 1000;

    test('不存在的短碼回 404', async () => {
        // 先放一筆別的短碼，確認查詢真的有比對 code，而不是因為表是空的才 404
        await db.insert(ShortUrls).values({ shortCode: 'other', targetUrl });

        const res = await request(app).get('/notExist');

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('不存在此網站');
    });

    // API 建不出停用或有期限的短碼，所以直接寫進資料庫
    test('停用的短碼回 404', async () => {
        await db.insert(ShortUrls).values({ shortCode: 'disabled', targetUrl, isActive: false });

        const res = await request(app).get('/disabled');

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('不存在此網站');
    });

    test('過期的短碼回 404', async () => {
        await db.insert(ShortUrls).values({ shortCode: 'expired', targetUrl, expiresAt: new Date(Date.now() - ONE_HOUR) });

        const res = await request(app).get('/expired');

        expect(res.status).toBe(404);
        expect(res.body.error).toBe('不存在此網站');
    });

    test('有期限但還沒過期的短碼回 302', async () => {
        await db.insert(ShortUrls).values({ shortCode: 'notYet', targetUrl, expiresAt: new Date(Date.now() + ONE_HOUR) });

        const res = await request(app).get('/notYet');

        expect(res.status).toBe(302);
        expect(res.headers.location).toBe(targetUrl);
    });
});

describe('撞碼重試', () => {
    const takenRow = { shortCode: 'taken', targetUrl: 'https://example.com/old' };

    beforeEach(async () => {
        await db.insert(ShortUrls).values(takenRow);
    });

    test('前兩次撞碼，第三次成功', async () => {
        vi.mocked(makeCode).mockReturnValueOnce('taken').mockReturnValueOnce('taken').mockReturnValueOnce('fresh');

        const res = await postUrl({ url: 'https://example.com/new' });

        expect(res.status).toBe(200);
        expect(res.body.new_url).toBe('fresh');
        expect(makeCode).toHaveBeenCalledTimes(3);

        // 原本的短碼不能被新網址蓋掉
        const rows = await db.select().from(ShortUrls).where(eq(ShortUrls.shortCode, 'taken'));
        expect(rows).toMatchObject([takenRow]);
    });

    test('連續 5 次撞碼回 500', async () => {
        vi.mocked(makeCode).mockReturnValue('taken');

        const res = await postUrl({ url: 'https://example.com/new' });

        expect(res.status).toBe(500);
        expect(res.body.error).toBe('短碼產生失敗，請重試');
        expect(makeCode).toHaveBeenCalledTimes(5);
    });
});
