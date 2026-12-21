import request from 'supertest';
import app from '../src/app.js';
import { test, expect, describe } from 'vitest';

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
