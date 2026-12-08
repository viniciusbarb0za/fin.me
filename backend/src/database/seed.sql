INSERT INTO categories (name, color_hex) VALUES
    ('Uber', '#000000'),
    ('iFood', '#EA1D2C'),
    ('Contas', '#2563EB'),
    ('Mercado', '#16A34A'),
    ('Lazer', '#9333EA'),
    ('Saúde', '#0891B2')
ON CONFLICT (name) DO NOTHING;

INSERT INTO accounts (name, institution_type, current_balance)
SELECT 'Nubank', 'bank', 2500.00
WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE name = 'Nubank');

INSERT INTO accounts (name, institution_type, current_balance)
SELECT 'PicPay', 'wallet', 500.00
WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE name = 'PicPay');

INSERT INTO cards (account_id, name, credit_limit, current_debt, closing_day, due_day)
SELECT a.id, 'Nubank', 5000.00, 750.00, 5, 12
FROM accounts a
WHERE a.name = 'Nubank'
  AND NOT EXISTS (SELECT 1 FROM cards c WHERE c.name = 'Nubank');
