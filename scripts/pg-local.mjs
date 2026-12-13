import EmbeddedPostgres from 'embedded-postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const mode = process.argv[2] || 'all'; // 'dev', 'test', or 'all'

async function startInstance({ name, port, user, password, dbName, dataDir }) {
  const pgVersionFile = path.join(dataDir, 'PG_VERSION');
  const isInitialized = fs.existsSync(pgVersionFile);

  if (!isInitialized && fs.existsSync(dataDir)) {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user,
    password,
    port,
    persistent: true,
    onLog: (msg) => {
      if (process.env.PG_DEBUG) console.log(`[${name}] ${msg}`);
    }
  });

  if (!isInitialized) {
    await pg.initialise();
  }

  await pg.start();

  try {
    await pg.createDatabase(dbName);
    console.log(`[pg-local] Created database "${dbName}" on port ${port}`);
  } catch {
    console.log(`[pg-local] Database "${dbName}" ready on port ${port}`);
  }

  return pg;
}

const instances = [];

async function main() {
  if (mode === 'dev' || mode === 'all') {
    instances.push(
      await startInstance({
        name: 'dev',
        port: 5432,
        user: 'converge',
        password: 'converge_dev_password',
        dbName: 'converge_db',
        dataDir: path.join(rootDir, '.pgdata')
      })
    );
  }

  if (mode === 'test' || mode === 'all') {
    instances.push(
      await startInstance({
        name: 'test',
        port: 5433,
        user: 'converge',
        password: 'converge_test_password',
        dbName: 'converge_test_db',
        dataDir: path.join(rootDir, '.pgdata-test')
      })
    );
  }

  console.log('[pg-local] PostgreSQL instances running. Press Ctrl+C to stop.');
}

async function shutdown() {
  console.log('\n[pg-local] Stopping PostgreSQL instances...');
  for (const pg of instances) {
    try {
      await pg.stop();
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((err) => {
  console.error('[pg-local] Failed to start:', err);
  process.exit(1);
});
