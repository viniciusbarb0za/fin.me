const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../..', '.env') });
const express = require('express');
const cors = require('cors');
const accountsRoutes = require('./routes/accounts.routes');
const cardsRoutes = require('./routes/cards.routes');
const categoriesRoutes = require('./routes/categories.routes');
const expensesRoutes = require('./routes/expenses.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const incomesRoutes = require('./routes/incomes.routes');
const planningRoutes = require('./routes/planning.routes');
const db = require('./config/db');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || `http://localhost:${process.env.PORT || 3000}`).split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origem não permitida pelo CORS.')); } }));
app.use(express.json({ limit: '100kb' }));
app.use('/api/accounts', accountsRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/incomes', incomesRoutes);
app.use('/api/planning', planningRoutes);
app.use(express.static(path.resolve(__dirname, '../../frontend')));
app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
app.use((error, req, res, next) => {
  // O stack completo fica apenas no log; a resposta informa a causa útil para a interface.
  console.error(`[${req.method} ${req.originalUrl}]`, error);
  if (res.headersSent) return next(error);

  const isJsonError = error.type === 'entity.parse.failed';
  const status = Number(error.status || error.statusCode || (isJsonError ? 400 : 500));
  const safeStatus = status >= 400 && status <= 599 ? status : 500;
  const response = {
    error: isJsonError ? 'JSON inválido no corpo da requisição.' : (error.message || 'Erro desconhecido na API.'),
    status: safeStatus
  };

  // Erros do PostgreSQL normalmente possuem a explicação mais precisa nestes campos.
  if (error.code) response.code = error.code;
  if (error.detail) response.detail = error.detail;
  if (error.hint) response.hint = error.hint;
  res.status(safeStatus).json(response);
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Fin.me disponível na porta ${port}`);
  const generateRecurring = async () => {
    let client;
    try {
      client = await db.connect();
      await client.query('BEGIN');
      const { rows } = await client.query("SELECT * FROM recurring_expenses WHERE status='active' AND next_date<=CURRENT_DATE AND (end_date IS NULL OR next_date<=end_date) FOR UPDATE");
      for (const item of rows) {
        const key = `Recurring:${item.id}:${item.next_date.toISOString().slice(0,10)}`;
        const exists = await client.query('SELECT 1 FROM expenses WHERE notes=$1', [key]);
        if (!exists.rowCount) {
          const updated = await client.query('UPDATE accounts SET current_balance=current_balance-$1 WHERE id=$2 AND current_balance >= $1 RETURNING id',[item.amount,item.account_id]);
          if (!updated.rowCount) { console.warn(`Recorrência ${item.id} aguardando saldo suficiente na conta.`); continue; }
          await client.query('INSERT INTO expenses(description,amount,expense_date,category_id,account_id,installments,notes) VALUES($1,$2,$3,$4,$5,1,$6)', [item.description,item.amount,item.next_date,item.category_id,item.account_id,key]);
        }
        await client.query(`UPDATE recurring_expenses SET last_generated_date=next_date,next_date=CASE frequency WHEN 'weekly' THEN next_date+7 WHEN 'monthly' THEN (next_date+INTERVAL '1 month')::date WHEN 'yearly' THEN (next_date+INTERVAL '1 year')::date END,status=CASE WHEN end_date IS NOT NULL AND CASE frequency WHEN 'weekly' THEN next_date+7 WHEN 'monthly' THEN (next_date+INTERVAL '1 month')::date WHEN 'yearly' THEN (next_date+INTERVAL '1 year')::date END>end_date THEN 'completed' ELSE status END WHERE id=$1`, [item.id]);
      }
      await client.query('COMMIT');
    } catch (error) {
      if (client) { try { await client.query('ROLLBACK'); } catch {} }
      console.error('Geração de recorrências indisponível; nova tentativa na próxima execução:', error.message);
    } finally { client?.release(); }
  };
  generateRecurring();
  setInterval(generateRecurring, 60 * 60 * 1000);
});
