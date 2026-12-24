import { createClient } from 'redis';
import { REDIS_URL } from './config.js';

// 跟 bbsign 共用同一個 Redis，所有 key 都要加這個前綴避免撞名
export const REDIS_PREFIX = 'shortUrl:';

export const redis = createClient({
    url: REDIS_URL,
    disableOfflineQueue: true,
    socket: {
        // 斷線重連，最多三秒避免瘋狂重連
        reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
    },
});

redis.on('error', (err) => {
    console.error('[redis] 發生錯誤:', err instanceof Error ? err.message : err);
});

redis.on('ready', () => console.info('[redis]: 連線成功'));

export const connectRedis = async () => {
    if (!redis.isOpen) await redis.connect();
};

export const closeRedis = async () => {
    if (redis.isOpen) await redis.close();
};
