const express = require('express');
const db = require('../config/db');
const router = express.Router();
const validId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;
const money = (v) => /^\d{1,10}(\.\d{1,2})?$/.test(String(v)) && Number(v) > 0;
const validDate = (v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)));

router.get('/', async (req, res, next) => {
  try {
    const values = [], where = [];
    if (req.query.month) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month)) return res.status(400).json({ error: 'Mês deve usar o formato YYYY-MM.' }); values.push(`${req.query.month}-01`); where.push(`i.income_date >= $1::date AND i.income_date < ($1::date + INTERVAL '1 month')`); }
    const { rows } = await db.query(`SELECT i.*, a.name AS account_name FROM incomes i JOIN accounts a ON a.id=i.account_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY i.income_date DESC, i.id DESC`, values);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  const { description, amount, income_date, account_id, notes = null } = req.body;
  if (typeof description !== 'string' || !description.trim() || description.trim().length > 200 || !money(amount) || !validId(account_id) || !validDate(income_date)) return res.status(400).json({ error: 'Informe descrição, valor, data e conta válidos.' });
  const client = await db.connect();
  try { await client.query('BEGIN'); const account = await client.query('UPDATE accounts SET current_balance=current_balance+$1 WHERE id=$2 RETURNING id', [amount, account_id]); if (!account.rowCount) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Conta não encontrada.' }); } const { rows } = await client.query(`INSERT INTO incomes(description,amount,income_date,account_id,notes) VALUES($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5) RETURNING *`, [description.trim(), amount, income_date || null, account_id, notes]); await client.query('COMMIT'); res.status(201).json(rows[0]); } catch (e) { await client.query('ROLLBACK'); next(e); } finally { client.release(); }
});

router.put('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  const { description, amount, income_date, account_id, notes = null } = req.body;
  if (typeof description !== 'string' || !description.trim() || description.trim().length > 200 || !money(amount) || !validId(account_id) || !validDate(income_date)) return res.status(400).json({ error: 'Informe descrição, valor, data e conta válidos.' });
  const client = await db.connect();
  try { await client.query('BEGIN'); const old = (await client.query('SELECT * FROM incomes WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0]; if (!old) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Entrada não encontrada.' }); } await client.query('UPDATE accounts SET current_balance=current_balance-$1 WHERE id=$2',[old.amount,old.account_id]); const account = await client.query('UPDATE accounts SET current_balance=current_balance+$1 WHERE id=$2 RETURNING id',[amount,account_id]); if (!account.rowCount) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Conta não encontrada.' }); } const { rows } = await client.query('UPDATE incomes SET description=$1,amount=$2,income_date=$3,account_id=$4,notes=$5 WHERE id=$6 RETURNING *',[description.trim(),amount,income_date||old.income_date,account_id,notes,req.params.id]); await client.query('COMMIT'); res.json(rows[0]); } catch (e) { await client.query('ROLLBACK'); next(e); } finally { client.release(); }
});

router.delete('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  const client = await db.connect();
  try { await client.query('BEGIN'); const { rows } = await client.query('DELETE FROM incomes WHERE id=$1 RETURNING *', [req.params.id]); if (!rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Entrada não encontrada.' }); } const account = await client.query('UPDATE accounts SET current_balance=current_balance-$1 WHERE id=$2 AND current_balance >= $1 RETURNING id', [rows[0].amount, rows[0].account_id]); if (!account.rowCount) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Saldo da conta não permite estornar esta entrada.' }); } await client.query('COMMIT'); res.status(204).end(); } catch (e) { await client.query('ROLLBACK'); next(e); } finally { client.release(); }
});
module.exports = router;
