import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from './pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const sql = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  console.log('Applying schema.sql...');
  await pool.query(sql);

  const strigaSql = readFileSync(join(__dirname, 'schema_striga.sql'), 'utf8');
  console.log('Applying schema_striga.sql...');
  await pool.query(strigaSql);

  const v2Sql = readFileSync(join(__dirname, 'schema_v2.sql'), 'utf8');
  console.log('Applying schema_v2.sql...');
  await pool.query(v2Sql);

  const v1Sql = readFileSync(join(__dirname, 'schema_v1.sql'), 'utf8');
  console.log('Applying schema_v1.sql...');
  await pool.query(v1Sql);

  console.log('Done.');
  await pool.end();
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
