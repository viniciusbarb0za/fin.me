<<<<<<< HEAD
# Fin.me

Aplicação pessoal de organização financeira com Node.js, Express e PostgreSQL.

## Configuração local

1. Copie `.env.example` para `.env`.
2. Defina uma senha longa e exclusiva em `DB_PASSWORD`.
3. Mantenha `DB_BIND_ADDRESS=127.0.0.1` para não expor o PostgreSQL na rede.
4. Execute `docker compose up -d`.
5. Em `backend/`, execute `npm install` e `npm start`.
6. Acesse `http://localhost:3000`.

Não publique `.env`, backups, dados pessoais ou credenciais. O `.env` está ignorado pelo Git; confira também o histórico do repositório antes do primeiro push.

## Aviso de implantação

Este projeto foi criado para uso pessoal local. A API ainda não implementa autenticação de usuários. Não exponha a aplicação à internet nem a use para armazenar dados financeiros de terceiros sem adicionar autenticação/autorização, HTTPS e controles de segurança de produção.
=======
# fin.me
>>>>>>> 441f9006b5d1cc175492f6a91bf4200f3fa17f91
