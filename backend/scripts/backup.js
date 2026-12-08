const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const dir = path.resolve(__dirname, '../../backups');
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const output = path.join(dir, `finme-${stamp}.sql`);
const args = ['-h', process.env.DB_HOST || 'localhost', '-p', process.env.DB_PORT || '5432', '-U', process.env.DB_USER || 'finme', '-d', process.env.DB_NAME || 'finme', '-f', output];
const child = spawn('pg_dump', args, { env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || '' }, stdio: 'inherit' });
child.on('error', (error) => { console.error('Não foi possível executar pg_dump:', error.message); process.exitCode = 1; });
child.on('exit', (code) => { if (code === 0) console.log(`Backup criado em ${output}`); process.exitCode = code ?? 1; });
