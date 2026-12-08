# Fin.me

Aplicação web pessoal para organizar finanças, acompanhar gastos e visualizar a evolução do orçamento em um único painel.

O projeto combina uma API REST em Node.js/Express, PostgreSQL e uma interface web responsiva. Foi pensado para uso local na rede pessoal.

## Funcionalidades

- Dashboard com gastos do mês, saldos, dívidas e evolução financeira.
- Cadastro e gerenciamento de contas, cartões e categorias.
- Registro de despesas pagas no crédito, débito ou Pix.
- Controle de limite e dívida atual dos cartões.
- Registro de pagamento de fatura.
- Filtros por mês, categoria, conta e cartão.
- Gráficos e valores formatados em reais (BRL).
- Backup do banco de dados por `pg_dump`.

## Stack

- **Frontend:** HTML, CSS, JavaScript, Tailwind CSS, jQuery e Chart.js via CDN.
- **Backend:** Node.js, Express, `pg`, CORS e dotenv.
- **Banco de dados:** PostgreSQL 16, executado com Docker Compose.

## Requisitos

- Node.js 18 ou superior
- npm
- Docker Desktop com Docker Compose

## Como executar

1. Crie o arquivo de ambiente:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edite `.env` e substitua `DB_PASSWORD` por uma senha longa e exclusiva.

3. Inicie o PostgreSQL:

   ```powershell
   docker compose up -d
   ```

4. Instale as dependências do backend:

   ```powershell
   Set-Location backend
   npm install
   ```

5. Inicie a aplicação:

   ```powershell
   npm start
   ```

6. Abra [http://localhost:3000](http://localhost:3000).

O banco é inicializado pelos arquivos em `backend/src/database/` na primeira criação do volume do PostgreSQL.

## Desenvolvimento

Para iniciar o servidor com reinicialização automática:

```powershell
Set-Location backend
npm run dev
```

Para criar um backup do banco:

```powershell
Set-Location backend
npm run backup
```

## Estrutura do projeto

```text
.
├── backend/
│   ├── scripts/              # Scripts operacionais, como backup
│   └── src/
│       ├── config/           # Conexão com o PostgreSQL
│       ├── database/         # Schema, seed e migrações
│       ├── routes/            # Rotas da API REST
│       └── server.js         # Inicialização do Express
├── frontend/
│   ├── css/                  # Estilos da interface
│   ├── js/                   # Dashboard, lançamentos e integrações com a API
│   └── index.html            # Aplicação web
├── docker-compose.yml
└── .env.example
```

## API

As principais áreas da API são:

| Recurso | Prefixo |
| --- | --- |
| Contas | `/api/accounts` |
| Cartões | `/api/cards` |
| Categorias | `/api/categories` |
| Gastos | `/api/expenses` |
| Receitas | `/api/incomes` |
| Planejamento | `/api/planning` |
| Dashboard | `/api/dashboard` |

O endpoint de resumo do dashboard aceita o mês no formato `YYYY-MM`:

```text
GET /api/dashboard/summary?month=2026-12
```

## Dados e segurança

- Nunca versione `.env`, senhas, backups ou dados financeiros reais.
- O PostgreSQL fica vinculado a `127.0.0.1` por padrão para não ser exposto na rede.
- A aplicação ainda não possui autenticação de usuários.
- Não exponha o servidor à internet nem armazene dados de terceiros sem implementar autenticação, autorização, HTTPS e controles adicionais de segurança.

## Documentação adicional

O arquivo [`finme.md`](finme.md) contém a especificação técnica, o modelo de dados e o backlog detalhado do projeto.
