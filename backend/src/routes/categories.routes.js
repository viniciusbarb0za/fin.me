const express = require('express');
const db = require('../config/db');
const router = express.Router();
const validId = (id) => /^\d+$/.test(id) && Number(id) > 0;

router.get('/', async (req, res, next) => {
  try { const { rows } = await db.query('SELECT * FROM categories ORDER BY name'); res.json(rows); } catch (e) { next(e); }
});
router.post('/', async (req, res, next) => {
  const { name, color_hex = '#6366F1' } = req.body;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || !/^#[0-9a-fA-F]{6}$/.test(color_hex)) return res.status(400).json({ error: 'Informe nome (até 80 caracteres) e cor hexadecimal válida.' });
  try { const { rows } = await db.query('INSERT INTO categories(name,color_hex) VALUES($1,$2) RETURNING *', [name.trim(), color_hex]); res.status(201).json(rows[0]); }
  catch (e) { if (e.code === '23505') return res.status(409).json({ error: 'Já existe uma categoria com esse nome.' }); next(e); }
});
router.put('/:id', async (req, res, next) => {
  const { name, color_hex } = req.body;
  if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || !/^#[0-9a-fA-F]{6}$/.test(color_hex)) return res.status(400).json({ error: 'Informe nome (até 80 caracteres) e cor hexadecimal válida.' });
  try { const { rows } = await db.query('UPDATE categories SET name=$1,color_hex=$2 WHERE id=$3 RETURNING *', [name.trim(), color_hex, req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Categoria não encontrada.' }); res.json(rows[0]); }
  catch (e) { if (e.code === '23505') return res.status(409).json({ error: 'Já existe uma categoria com esse nome.' }); next(e); }
});
router.delete('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'ID inválido.' });
  try { const { rows } = await db.query('DELETE FROM categories WHERE id=$1 RETURNING id', [req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Categoria não encontrada.' }); res.status(204).end(); }
  catch (e) { if (e.code === '23503') return res.status(409).json({ error: 'Categoria possui gastos vinculados e não pode ser removida.' }); next(e); }
});
module.exports = router;
