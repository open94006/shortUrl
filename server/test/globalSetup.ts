import { runMigrations } from '../src/migration.js';
import { pool } from '../src/db.js';

export async function setup() {
    await runMigrations();
    await pool.end();
}
