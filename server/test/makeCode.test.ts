import { describe, expect, test } from 'vitest';
import { makeCode } from '../src/makeCode.js';

const CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

// 10 萬個字元；makeCode 單次長度太大會超過 getRandomValues 的 65536 bytes 上限，所以分多次產生
const makeSample = () => Array.from({ length: 12_500 }, () => makeCode(8)).join('');

describe('makeCode', () => {
    test('預設長度為 8', () => {
        expect(makeCode()).toHaveLength(8);
    });

    test.each([1, 7, 20, 100])('自訂長度 %s', (len) => {
        expect(makeCode(len)).toHaveLength(len);
    });

    test('所有字元都在 [0-9a-zA-Z]', () => {
        expect(makeSample()).toMatch(/^[0-9a-zA-Z]+$/);
    });

    test.each([0, -1, 1.5])('長度為 %s 時丟 RangeError', (len) => {
        expect(() => makeCode(len)).toThrow(RangeError);
    });

    test('10 萬個字元中，每個字元出現比例在 1/62 ± 20% 內', () => {
        const sample = makeSample();
        expect(sample).toHaveLength(100_000);

        const counts = new Map<string, number>();
        for (const char of sample) counts.set(char, (counts.get(char) ?? 0) + 1);

        const expected = 1 / CHARS.length;
        for (const char of CHARS) {
            const ratio = (counts.get(char) ?? 0) / sample.length;
            expect(ratio, `字元 ${char}`).toBeGreaterThanOrEqual(expected * 0.8);
            expect(ratio, `字元 ${char}`).toBeLessThanOrEqual(expected * 1.2);
        }
    });
});
