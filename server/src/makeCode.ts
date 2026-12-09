const CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASE = CHARS.length; // 62
const MAX_VALID_BYTE = Math.floor(256 / BASE) * BASE; // 248

export function makeCode(len = 8): string {
    if (!Number.isInteger(len) || len <= 0) {
        throw new RangeError('字串長需要是正整數');
    }

    let code = '';
    const pool = new Uint8Array(Math.max(len * 2, 32));

    while (code.length < len) {
        crypto.getRandomValues(pool);
        for (let i = 0; i < pool.length && code.length < len; i++) {
            const n = pool[i];
            if (n !== undefined && n < MAX_VALID_BYTE) {
                code += CHARS[n % BASE];
            }
        }
    }

    return code;
}
