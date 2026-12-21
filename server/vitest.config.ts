import { defineConfig } from 'vitest/config';

process.loadEnvFile('env/test.env');

export default defineConfig({
    test: {
        globalSetup: './test/globalSetup.ts',
        setupFiles: './test/setup.ts',
    },
});
