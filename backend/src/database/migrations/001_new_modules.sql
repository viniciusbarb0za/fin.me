CREATE TABLE IF NOT EXISTS recurring_expenses (
 id SERIAL PRIMARY KEY, description VARCHAR(200) NOT NULL, amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
 category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
 frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('weekly','monthly','yearly')), start_date DATE NOT NULL,
 end_date DATE, due_day INTEGER CHECK (due_day BETWEEN 1 AND 31), status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','cancelled','completed')),
 next_date DATE NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE recurring_expenses ADD COLUMN IF NOT EXISTS last_generated_date DATE;

CREATE TABLE IF NOT EXISTS installments (
 id SERIAL PRIMARY KEY, description VARCHAR(200) NOT NULL, total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount > 0), installment_amount NUMERIC(12,2) NOT NULL CHECK (installment_amount > 0),
 total_installments INTEGER NOT NULL CHECK (total_installments > 1), purchase_date DATE NOT NULL, card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE RESTRICT,
 category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT, status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','paid','cancelled')), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS installment_expenses (
 id SERIAL PRIMARY KEY, installment_id INTEGER NOT NULL REFERENCES installments(id) ON DELETE CASCADE, installment_number INTEGER NOT NULL,
 expense_id INTEGER UNIQUE REFERENCES expenses(id) ON DELETE SET NULL, due_date DATE NOT NULL, amount NUMERIC(12,2) NOT NULL,
 UNIQUE(installment_id, installment_number)
);
CREATE TABLE IF NOT EXISTS budgets (
 id SERIAL PRIMARY KEY, category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE, month DATE NOT NULL, amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(category_id, month)
);
CREATE TABLE IF NOT EXISTS financial_goals (
 id SERIAL PRIMARY KEY, name VARCHAR(120) NOT NULL, description TEXT, target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount > 0), initial_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (initial_amount >= 0), deadline DATE, status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','cancelled')), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS goal_contributions (
 id SERIAL PRIMARY KEY, goal_id INTEGER NOT NULL REFERENCES financial_goals(id) ON DELETE CASCADE, amount NUMERIC(12,2) NOT NULL CHECK (amount > 0), contribution_date DATE NOT NULL DEFAULT CURRENT_DATE, notes TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
