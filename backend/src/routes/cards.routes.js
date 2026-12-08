const express = require('express');
const db = require('../config/db');
const router = express.Router();
const validId = (id) => /^\d+$/.test(id) && Number(id) > 0;
const money = (v) => v !== undefined && /^\d{1,10}(\.\d{1,2})?$/.test(String(v)) && Number(v) <= 9999999999.99;
const day = (v) => v == null || (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 31);
const listSql = `SELECT c.*, a.name AS account_name, CASE WHEN c.credit_limit > 0 THEN ROUND(c.current_debt / c.credit_limit * 100, 2) ELSE 0 END AS usage_percent FROM cards c LEFT JOIN accounts a ON a.id=c.account_id ORDER BY c.name`;
router.get('/', async (req,res,next) => { try { const { rows }=await db.query(listSql); res.json(rows); } catch(e){next(e);} });
router.post('/', async (req,res,next) => {
 const { account_id=null,name,credit_limit=0,current_debt=0,closing_day=null,due_day=null }=req.body;
 if(typeof name!=='string'||!name.trim()||name.trim().length>100||!money(credit_limit)||!money(current_debt)||!day(closing_day)||!day(due_day)||account_id!==null&&(!validId(String(account_id)))) return res.status(400).json({error:'Dados de cartão inválidos.'});
 try { const {rows}=await db.query('INSERT INTO cards(account_id,name,credit_limit,current_debt,closing_day,due_day) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[account_id,name.trim(),credit_limit,current_debt,closing_day,due_day]); res.status(201).json(rows[0]); } catch(e){if(e.code==='23503')return res.status(400).json({error:'Conta vinculada não encontrada.'});next(e);}
});
router.put('/:id', async(req,res,next)=>{
 if(!validId(req.params.id))return res.status(400).json({error:'ID inválido.'});
 const {account_id,name,credit_limit,current_debt,closing_day,due_day}=req.body;
 if(name!==undefined&&(typeof name!=='string'||!name.trim()||name.trim().length>100)||credit_limit!==undefined&&!money(credit_limit)||current_debt!==undefined&&!money(current_debt)||closing_day!==undefined&&!day(closing_day)||due_day!==undefined&&!day(due_day)||account_id!==undefined&&account_id!==null&&!validId(String(account_id)))return res.status(400).json({error:'Dados de cartão inválidos.'});
 try {const {rows}=await db.query(`UPDATE cards SET account_id=CASE WHEN $1 THEN $2::integer ELSE account_id END,name=COALESCE($3,name),credit_limit=COALESCE($4::numeric,credit_limit),current_debt=COALESCE($5::numeric,current_debt),closing_day=CASE WHEN $6 THEN $7::integer ELSE closing_day END,due_day=CASE WHEN $8 THEN $9::integer ELSE due_day END WHERE id=$10 RETURNING *`,[account_id!==undefined,account_id??null,name?.trim()||null,credit_limit??null,current_debt??null,closing_day!==undefined,closing_day??null,due_day!==undefined,due_day??null,req.params.id]);if(!rows[0])return res.status(404).json({error:'Cartão não encontrado.'});res.json(rows[0]);}catch(e){if(e.code==='23503')return res.status(400).json({error:'Conta vinculada não encontrada.'});next(e);}
});
router.post('/:id/pay', async(req,res,next)=>{
 const {amount,pay_from_account_id=null}=req.body;
 if(!validId(req.params.id)||!money(amount)||Number(amount)<=0||pay_from_account_id!==null&&!validId(String(pay_from_account_id)))return res.status(400).json({error:'Informe cartão e valor de pagamento válidos.'});
 const client=await db.connect();
 try{await client.query('BEGIN');const card=await client.query('SELECT * FROM cards WHERE id=$1 FOR UPDATE',[req.params.id]);if(!card.rows[0]){await client.query('ROLLBACK');return res.status(404).json({error:'Cartão não encontrado.'});}if(Number(amount)>Number(card.rows[0].current_debt)){await client.query('ROLLBACK');return res.status(400).json({error:'Pagamento maior que a dívida atual.'});}
 if(pay_from_account_id){const account=await client.query('UPDATE accounts SET current_balance=current_balance-$1 WHERE id=$2 AND current_balance >= $1 RETURNING *',[amount,pay_from_account_id]);if(!account.rows[0]){await client.query('ROLLBACK');return res.status(400).json({error:'Conta não encontrada ou saldo insuficiente.'});}}
 const {rows}=await client.query('UPDATE cards SET current_debt=current_debt-$1 WHERE id=$2 RETURNING *',[amount,req.params.id]);await client.query('COMMIT');res.json({...rows[0],paid_amount:String(amount)});
 }catch(e){await client.query('ROLLBACK');next(e);}finally{client.release();}
});
router.delete('/:id',async(req,res,next)=>{if(!validId(req.params.id))return res.status(400).json({error:'ID inválido.'});try{const {rows}=await db.query('DELETE FROM cards WHERE id=$1 RETURNING id',[req.params.id]);if(!rows[0])return res.status(404).json({error:'Cartão não encontrado.'});res.status(204).end();}catch(e){next(e);}});
module.exports=router;
