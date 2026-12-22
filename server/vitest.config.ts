import { defineConfig } from 'vitest/config';

process.loadEnvFile('env/test.env');

export default defineConfig({
    test: {
        globalSetup: './test/globalSetup.ts',
        setupFiles: './test/setup.ts',
        fileParallelism: false, // 測試檔共用同一個 DB 和 Redis，不能同時跑
    },
});
