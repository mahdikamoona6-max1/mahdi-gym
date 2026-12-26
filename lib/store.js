'use strict';
// Postgres (Neon) storage. FIT_MEMORY=1 is only for local tests.
let pool, ready, mem;
function getPool() {
  if (!pool) {
    const { Pool } = require('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'off' ? false : { rejectUnauthorized: false }, max: 1 });
  }
  return pool;
}
async function init() {
  if (process.env.FIT_MEMORY === '1') { mem = mem || new Map(); return; }
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  if (!ready) ready = getPool().query('CREATE TABLE IF NOT EXISTS fit_kv (id text PRIMARY KEY, data text NOT NULL)');
  await ready;
}
module.exports = {
  async all() { await init(); if (mem) return [...mem.entries()].map(([id, data]) => ({ id, data })); return (await getPool().query('SELECT id,data FROM fit_kv')).rows; },
  async put(i, d) { await init(); if (mem) { mem.set(i, d); return; } await getPool().query('INSERT INTO fit_kv(id,data) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data', [i, d]); },
  async del(i) { await init(); if (mem) { mem.delete(i); return; } await getPool().query('DELETE FROM fit_kv WHERE id=$1', [i]); },
};
