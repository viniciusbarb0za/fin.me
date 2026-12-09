const express = require('express');
const db = require('../config/db');
const router = express.Router();
const validId = (id) => /^\d+$/.test(id) && Number(id) > 0;
const money = (v) => v !== undefined && /^\d{1,10}(\.\d{1,2})?$/.test(String(v)) && Number(v) <= 9999999999.99;
router.delete('/:id', async (req,res,next) => { if (!validId(req.params.id)) return next(); try { const { rows } = await db.query(`SELECT (SELECT COUNT(*) FROM cards WHERE account_id=$1) cards,(SELECT COUNT(*) FROM incomes WHERE account_id=$1) incomes,(SELECT COUNT(*) FROM expenses WHERE account_id=$1) expenses`,[req.params.id]); const x=rows[0]; const linked=[]; if(Number(x.cards))linked.push(`${x.cards} cartão(ões)`); if(Number(x.incomes))linked.push(`${x.incomes} entrada(s)`); if(Number(x.expenses))linked.push(`${x.expenses} gasto(s)`); if(linked.length)return res.status(409).json({error:`Não é possível excluir esta conta: existem registros vinculados (${linked.join(', ')}). Remova ou transfira esses registros primeiro.`}); next(); } catch(e){next(e);} });

router.get('/', async (req, res, next) => { try { const { rows } = await db.query('SELECT * FROM accounts ORDER BY name'); res.json(rows); } catch (e) { next(e); } });
router.post('/', async (req, res, next) => {
  const { name, institution_type = 'bank', current_balance = 0 } = req.body;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || !['bank','wallet','cash'].includes(institution_type) || !money(current_balance)) return res.status(400).json({ error: 'Dados de conta inválidos.' });
  try { const { rows } = await db.query('INSERT INTO accounts(name,institution_type,current_balance) VALUES($1,$2,$3) RETURNING *', [name.trim(), institution_type, current_balance]); res.status(201).json(rows[0]); } catch (e) { next(e); }
});
router.put('/:id', async (req, res, next) => {
  const { name, institution_type, current_balance } = req.body;
  if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 100) || institution_type !== undefined && !['bank','wallet','cash'].includes(institution_type) || current_balance !== undefined && !money(current_balance)) return res.status(400).json({ error: 'Dados de conta inválidos.' });
  try { const { rows } = await db.query(`UPDATE accounts SET name=COALESCE($1,name), institution_type=COALESCE($2,institution_type), current_balance=COALESCE($3::numeric,current_balance) WHERE id=$4 RETURNING *`, [name?.trim() || null, institution_type || null, current_balance ?? null, req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Conta não encontrada.' }); res.json(rows[0]); } catch (e) { next(e); }
});
router.delete('/:id', async (req, res, next) => { if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' }); try { const { rows } = await db.query('DELETE FROM accounts WHERE id=$1 RETURNING id', [req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Conta não encontrada.' }); res.status(204).end(); } catch (e) { next(e); } });
module.exports = router;
