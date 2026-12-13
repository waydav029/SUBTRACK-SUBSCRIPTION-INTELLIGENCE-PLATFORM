import { execFileSync } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import EmbeddedPostgres from 'embedded-postgres';
import pgLib from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, '.pgdata');
const binDir = path.join(
  rootDir,
  'node_modules',
  '@embedded-postgres',
  'windows-x64',
  'native',
  'bin'
);
const pgCtlPath = path.join(binDir, 'pg_ctl.exe');
const pgLogPath = path.join(rootDir, '.pg-server.log');

function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for PostgreSQL on port ${port}`));
          return;
        }
        setTimeout(attempt, 250);
      });
    };
    attempt();
  });
}

async function ensureDatabase() {
  for (let i = 0; i < 30; i += 1) {
    const client = new pgLib.Client({
      host: '127.0.0.1',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres',
    });
    try {
      await client.connect();
      const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = 'subtrack'`);
      if (res.rowCount === 0) {
        await client.query(`CREATE DATABASE "subtrack"`);
        console.log('Created database "subtrack"');
      }
      await client.end();
      return;
    } catch (err) {
      await client.end().catch(() => {});
      if (err?.code === '57P03' || err?.code === 'ECONNREFUSED') {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      throw err;
    }
  }
  throw new Error('PostgreSQL did not become ready in time');
}

async function main() {
  const embedded = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'postgres',
    password: 'postgres',
    port: 5432,
    persistent: true,
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    await embedded.initialise();
  }

  let usedRunas = false;
  try {
    await embedded.start();
  } catch {
    if (process.platform === 'win32' && fs.existsSync(pgCtlPath)) {
      usedRunas = true;
      execFileSync(
        'runas',
        ['/trustlevel:0x20000', `"${pgCtlPath}" -D "${dataDir}" -l "${pgLogPath}" start`],
        { stdio: 'inherit' }
      );
      await waitForPort(5432);
    } else {
      throw new Error('Could not start PostgreSQL');
    }
  }

  await ensureDatabase();
  console.log('Local PostgreSQL ready on postgresql://postgres:postgres@localhost:5432/subtrack');

  // Keep process alive while daemon is active
  const keepAlive = setInterval(() => {}, 30000);

  const shutdown = async () => {
    clearInterval(keepAlive);
    if (usedRunas && fs.existsSync(pgCtlPath)) {
      try {
        execFileSync('runas', ['/trustlevel:0x20000', `"${pgCtlPath}" -D "${dataDir}" stop`], {
          stdio: 'ignore',
        });
      } catch {
        // ignore
      }
    } else {
      await embedded.stop();
    }
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start local PostgreSQL:', err);
  process.exit(1);
});
