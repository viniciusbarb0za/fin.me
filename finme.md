# Especificação Técnica e Backlog — Plataforma de Organização Financeira Pessoal

> **Instrução para IA Assistente (VS Code / Cursor / Copilot):**  
> Leia este documento integralmente antes de gerar código. Siga a stack definida, respeite a modelagem do PostgreSQL (`NUMERIC(12,2)` para valores monetários), mantenha o código modular e atualize os checkboxes (`[ ]` -> `[x]`) conforme cada etapa for concluída.

---

## 1. Visão Geral do Projeto
Aplicação web de uso próprio para controle financeiro pessoal, permitindo:
- Cadastro de contas/instituições financeiras (ex.: Nubank, PicPay, Itaú) e seus respectivos saldos.
- Cadastro de cartões vinculados às contas, com controle de limite, dias de fechamento/vencimento e valor da fatura/dívida atual.
- Criação e gerenciamento de categorias personalizadas (ex.: Uber, iFood, Contas, Lazer).
- Lançamento de gastos vinculados a uma categoria e a um cartão ou conta (débito/Pix).
- Dashboards visuais com resumo mensal, gastos por categoria, evolução temporal e comprometimento de limite por cartão.

---

## 2. Stack Tecnológica Obrigatória
- **Banco de Dados:** PostgreSQL 16+ (rodando via Docker Compose).
- **Backend / API REST:** Node.js + Express (com `pg` ou `Prisma`/`Knex`, `dotenv`, `cors`).
- **Front-end:** HTML5 + Tailwind CSS (via Play CDN ou build local) + **jQuery** (AJAX, manipulação de DOM e eventos).
- **Gráficos:** Chart.js (via CDN).
- **Ambiente:** Docker Compose para o PostgreSQL.

---

## 3. Estrutura de Pastas Sugerida

```text
financas-pessoais/
├── docker-compose.yml
├── .env.example
├── .env
├── PROJETO_FINANCAS.md
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js              # Pool de conexão com PostgreSQL
│   │   ├── database/
│   │   │   ├── schema.sql         # DDL das tabelas e índices
│   │   │   └── seed.sql           # Categorias e dados iniciais de teste
│   │   ├── routes/
│   │   │   ├── accounts.routes.js
│   │   │   ├── cards.routes.js
│   │   │   ├── categories.routes.js
│   │   │   ├── expenses.routes.js
│   │   │   └── dashboard.routes.js
│   │   ├── controllers/
│   │   └── server.js              # Inicialização Express + arquivos estáticos
└── frontend/
    ├── index.html                 # Dashboard principal + modais/abas
    ├── css/
    │   └── custom.css
    └── js/
        ├── api.js                 # Wrapper $.ajax para chamadas à API
        ├── dashboard.js           # Renderização dos cards KPI e gráficos Chart.js
        ├── expenses.js            # CRUD e filtros de gastos
        └── accounts-cards.js      # CRUD de contas, cartões, pagamento de fatura e categorias
```

---

## 4. Modelagem do Banco de Dados (PostgreSQL)

### Regras de Dados
1. **Nunca** usar `FLOAT` ou `DOUBLE PRECISION` para moeda; utilizar sempre `NUMERIC(12,2)`.
2. Todo gasto (`expenses`) deve apontar para uma `category_id` e para **um** meio de pagamento (`card_id` OU `account_id`).
3. Ao registrar um gasto no crédito (`card_id` preenchido), o campo `current_debt` do respectivo cartão deve ser incrementado pelo valor do gasto.
4. Deve existir uma ação de **"Registrar Pagamento de Fatura"** no cartão, que abate ou zera `current_debt` (e opcionalmente desconta de `accounts.current_balance`).

### Esquema SQL (`backend/src/database/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS accounts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    institution_type VARCHAR(30) NOT NULL DEFAULT 'bank', -- 'bank', 'wallet', 'cash'
    current_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cards (
    id SERIAL PRIMARY KEY,
    account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    credit_limit NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    current_debt NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    closing_day INTEGER CHECK (closing_day BETWEEN 1 AND 31),
    due_day INTEGER CHECK (due_day BETWEEN 1 AND 31),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    color_hex VARCHAR(7) NOT NULL DEFAULT '#6366F1',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    description VARCHAR(200) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    card_id INTEGER REFERENCES cards(id) ON DELETE SET NULL,
    account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
    installments INTEGER NOT NULL DEFAULT 1 CHECK (installments >= 1),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_payment_source CHECK (
        (card_id IS NOT NULL AND account_id IS NULL) OR
        (card_id IS NULL AND account_id IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
CREATE INDEX IF NOT EXISTS idx_expenses_card ON expenses(card_id);
```

---

## 5. Contrato da API REST (Endpoints)

### Contas (`/api/accounts`)
- `GET /api/accounts` — Lista todas as contas e seus saldos.
- `POST /api/accounts` — Cria nova conta (`name`, `institution_type`, `current_balance`).
- `PUT /api/accounts/:id` — Atualiza dados ou ajusta saldo manualmente.
- `DELETE /api/accounts/:id` — Remove conta.

### Cartões (`/api/cards`)
- `GET /api/cards` — Lista todos os cartões com nome da conta vinculada, `credit_limit`, `current_debt` e percentual utilizado.
- `POST /api/cards` — Cria cartão (`account_id`, `name`, `credit_limit`, `current_debt`, `closing_day`, `due_day`).
- `PUT /api/cards/:id` — Edita limite, datas ou corrige valor devido (`current_debt`).
- `POST /api/cards/:id/pay` — Registra pagamento de fatura (`amount`, `pay_from_account_id` opcional), reduzindo `current_debt`.
- `DELETE /api/cards/:id` — Remove cartão.

### Categorias (`/api/categories`)
- `GET /api/categories` — Lista todas as categorias.
- `POST /api/categories` — Cria categoria (`name`, `color_hex`).
- `PUT /api/categories/:id` — Edita categoria.
- `DELETE /api/categories/:id` — Remove categoria (bloquear se houver gastos vinculados).

### Gastos (`/api/expenses`)
- `GET /api/expenses?month=YYYY-MM&category_id=&card_id=&account_id=` — Lista gastos com filtros combináveis e JOIN com categoria, cartão e conta.
- `POST /api/expenses` — Cria gasto e atualiza `cards.current_debt` (se crédito) ou `accounts.current_balance` (se débito/Pix) dentro de uma **transação SQL (`BEGIN`/`COMMIT`)**.
- `PUT /api/expenses/:id` — Edita gasto recalculando a diferença no cartão/conta.
- `DELETE /api/expenses/:id` — Exclui gasto e estorna o valor no cartão/conta dentro de transação SQL.

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/summary?month=YYYY-MM` — Retorna:
  - `total_month_expenses`: soma dos gastos no mês filtrado.
  - `total_cards_debt`: soma de `current_debt` de todos os cartões.
  - `total_accounts_balance`: soma de `current_balance` de todas as contas.
  - `top_category`: nome e valor da categoria com maior gasto no mês.
  - `by_category`: array `{ category, color_hex, total }` para gráfico de rosca/barra.
  - `monthly_evolution`: array dos últimos 6 meses `{ month, total }` para gráfico de colunas.
  - `cards_usage`: lista dos cartões com `name`, `current_debt`, `credit_limit` e `usage_percent`.

---

## 6. Requisitos de Interface (HTML + Tailwind CSS + jQuery)

1. **Layout:** Tema limpo e moderno (dark mode opcional ou slate/zinc claro com cards elevados), navegação por abas ou seções sem recarregar a página:
   - **Visão Geral (Dashboard)**
   - **Lançamentos (Gastos)**
   - **Contas & Cartões**
   - **Categorias**
2. **Cards de Resumo (KPIs) no topo:**
   - Gastos do Mês (BRL)
   - Dívida Total nos Cartões (BRL)
   - Saldo nas Contas (BRL)
   - Maior Categoria do Mês
3. **Gráficos (Chart.js):**
   - Gráfico de rosca (*Doughnut*): Distribuição de gastos por categoria no mês selecionado.
   - Gráfico de barras (*Bar*): Evolução de gastos nos últimos 6 meses.
   - Barras de progresso em Tailwind para cada cartão mostrando `R$ atual / R$ limite`.
4. **Formulário de Novo Gasto (Modal ou Drawer rápido):**
   - Campos: Descrição, Valor (R$), Data, Categoria (select dinâmico), Tipo de Pagamento (Cartão de Crédito vs. Conta/Débito/Pix), Cartão ou Conta (select dinâmico), Parcelas (opcional) e Observações.
   - Botão rápido `+ Nova Categoria` acessível sem perder o preenchimento.
5. **Formatação:** Todos os valores monetários exibidos no padrão brasileiro (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`).

---

## 7. Checklist de Pendências (Roadmap de Execução)

### Fase 1 — Infraestrutura e Banco de Dados
- [x] Criar `docker-compose.yml` com serviço `postgres:16-alpine`, volume persistente e variáveis de ambiente.
- [x] Criar `.env.example` e `.env` com `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `PORT`.
- [x] Criar `backend/src/database/schema.sql` com as tabelas `accounts`, `cards`, `categories` e `expenses`.
- [x] Criar `backend/src/database/seed.sql` com categorias iniciais (`Uber`, `iFood`, `Contas`, `Mercado`, `Lazer`, `Saúde`) e contas/cartões de exemplo (`Nubank`, `PicPay`).
- [x] Configurar `backend/package.json` e `backend/src/config/db.js` com pool de conexão `pg`.

### Fase 2 — API REST no Backend
- [x] Configurar `backend/src/server.js` com Express, `cors`, `express.json()` e servir a pasta `frontend/` como estática.
- [x] Implementar CRUD completo de `/api/categories`.
- [x] Implementar CRUD completo de `/api/accounts`.
- [x] Implementar CRUD completo de `/api/cards` + endpoint `POST /api/cards/:id/pay` (pagamento de fatura).
- [x] Implementar CRUD de `/api/expenses` usando transações SQL (`BEGIN`/`COMMIT`/`ROLLBACK`) para manter `current_debt` dos cartões e `current_balance` das contas sempre sincronizados.
- [x] Implementar endpoint agregado `GET /api/dashboard/summary` com filtros por mês (`YYYY-MM`).

### Fase 3 — Front-end (HTML + Tailwind CSS + jQuery)
- [x] Estruturar `frontend/index.html` com Tailwind CSS CDN, jQuery CDN, Chart.js CDN, seletor global de mês/ano e navegação entre abas.
- [x] Criar `frontend/js/api.js` centralizando chamadas `$.ajax` e tratamento visual de erros/toasts.
- [x] Implementar tela/aba **Contas & Cartões** (cadastrar Nubank/PicPay, cadastrar cartões com limite e dívida atual, botão de pagar fatura).
- [x] Implementar tela/aba **Categorias** (criar, editar cor/nome e excluir).
- [x] Implementar tela/aba **Lançamentos** + Modal de Novo Gasto com filtros por mês, categoria e cartão.
- [x] Implementar **Dashboard** (`frontend/js/dashboard.js`) conectando os KPIs, barras de limite por cartão e gráficos Chart.js.

### Fase 4 — Polimento e Uso Diário
- [x] Adicionar validação de formulários no front-end e back-end.
- [x] Criar script simples de backup do banco (`pg_dump`) no `package.json` (`npm run backup`).
- [x] Revisar responsividade mobile para lançar gastos pelo celular na rede local.
