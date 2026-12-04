import { Client } from '@neondatabase/serverless';
import { readFileSync } from 'node:fs';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const db = new Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query('BEGIN');
  await db.query("SET LOCAL lock_timeout = '10s'");
  for (let number = 1; number <= 7; number++) {
    const file = new URL('../database/staff-00' + number + '.sql', import.meta.url);
    const sql = readFileSync(file, 'utf8').trim();
    if (!sql.startsWith('BEGIN;') || !sql.endsWith('COMMIT;')) throw new Error('Unexpected migration boundary');
    await db.query(sql.slice(6, -7));
  }
  await db.query('SELECT id FROM staff_employees LIMIT 0');
  await db.query('COMMIT');
  console.log('Staff migrations 001-007 committed');
} catch (error) {
  await db.query('ROLLBACK');
  console.error('Staff schema migration failed', error.code, error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
