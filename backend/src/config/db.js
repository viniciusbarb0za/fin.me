const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'finme',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'finme',
});

pool.on('error', (error) => {
  console.error('Erro inesperado no pool do PostgreSQL:', error);
});

const migration = fs.readFileSync(path.resolve(__dirname, '../database/migrations/001_new_modules.sql'), 'utf8');
pool.query(migration).catch((error) => console.error('Erro ao aplicar migrações:', error.message));

module.exports = pool;
