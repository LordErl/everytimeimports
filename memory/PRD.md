# PRD - Portal de Perfumes de Luxo - Imports Every Time

## Problema Original
Criar uma nova página para importseverytime.com destinada à venda de perfumes de luxo, inspirada na estética da Chanel e elementos de fragrâncias do Fragrantica.

## Última Atualização: 23/02/2026

---

## ✅ O QUE FOI IMPLEMENTADO NESTA SESSÃO

### 1. Migração para Supabase
- ✅ Banco de dados migrado de MongoDB para Supabase (PostgreSQL)
- ✅ SQLAlchemy com async support
- ✅ Alembic para migrações
- ✅ Dados existentes (perfumes, admin, ratings) migrados

### 2. Sistema de Pagamentos
- ✅ **Mercado Pago**: PIX, Cartão de Crédito, Boleto
- ✅ **Banco Cora**: Boleto Bancário
- ✅ Gateway padrão configurável
- ✅ Painel de configuração no admin
- ✅ Webhooks para atualização de status

### 3. Sistema de Checkout Completo
- ✅ Cálculo de totais com descontos
- ✅ Integração com fidelidade (desconto por nível)
- ✅ Uso de pontos como desconto
- ✅ Geração de QR Code PIX
- ✅ Geração de Boleto (MP e Cora)
- ✅ Webhook de confirmação de pagamento

### 4. Clube de Fidelidade
- ✅ 4 níveis: Bronze, Prata (5%), Ouro (10%), Platina (15%)
- ✅ Sistema de pontos por compra
- ✅ Multiplicador de pontos por nível
- ✅ Desconto automático no checkout
- ✅ Histórico de transações de pontos

### 5. Sistema de Email Marketing
- ✅ Integração com Resend
- ✅ Opção de SMTP próprio
- ✅ Campanhas de email
- ✅ Envio em massa para newsletter/clientes
- ✅ Templates de email (confirmação, boas-vindas, campanhas)

### 6. Sistema de Comentários
- ✅ Comentários nos produtos
- ✅ Moderação pelo admin (aprovar/rejeitar)
- ✅ Avaliação com estrelas
- ✅ Badge de nível de fidelidade nos comentários

### 7. Painel Admin Atualizado
- ✅ Dashboard com estatísticas do Supabase
- ✅ Configurações de Pagamentos (Mercado Pago + Cora)
- ✅ Configurações de Email (Resend + SMTP)
- ✅ Configurações de Fidelidade
- ✅ Moderação de Comentários
- ✅ Campanhas de Email Marketing
- ✅ Testes de conexão (pagamentos e email)

---

## Arquitetura Atual

### Backend (FastAPI + Supabase)
```
/app/backend/
├── server.py          # Servidor principal com rotas públicas
├── database.py        # Configuração Supabase/SQLAlchemy
├── models.py          # Modelos SQLAlchemy (18 tabelas)
├── routes/
│   ├── admin_routes.py    # Rotas administrativas
│   └── checkout_routes.py # Checkout e pagamentos
├── services/
│   ├── mercadopago_service.py  # Integração Mercado Pago
│   ├── cora_service.py         # Integração Banco Cora
│   ├── email_service.py        # Resend + SMTP
│   └── loyalty_service.py      # Clube de fidelidade
├── alembic/           # Migrações do banco
└── .env               # Configurações (Supabase, MP, Cora, etc.)
```

### Frontend (React + Tailwind)
```
/app/frontend/src/
├── pages/
│   ├── HomePage.jsx      # Página principal
│   ├── CatalogPage.jsx   # Catálogo
│   ├── ProductPage.jsx   # Produto + Comentários
│   ├── ComparePage.jsx   # Comparador
│   └── AdminPage.jsx     # Admin completo
├── components/
│   └── custom/           # Componentes customizados
└── lib/
    └── api.js            # API client atualizada
```

---

## Credenciais e Configurações

### Supabase
- URL: `aws-0-us-west-2.pooler.supabase.com:6543`
- Projeto: `sylquwdtseqljfzeqkme`

### Mercado Pago
- Public Key: `APP_USR-0edd173c-6f03-40f7-b816-7f72c7966830`
- Access Token: Configurado no .env

### Banco Cora
- Client ID: `int-5PTFg75sSxJfcIYUFgQWqe`
- Certificados: Precisam ser colocados em `/app/backend/certs/cora/`

### Admin
- Email: admin@importseverytime.com
- Senha: admin123456 (mudar em produção)

---

## Backlog

### P0 (Urgente)
- Nenhum pendente

### P1 (Próximo Sprint)
- [ ] Upload dos certificados do Cora para produção
- [ ] Configurar chave da API Resend
- [ ] Testar fluxo completo de checkout em produção
- [ ] Página de status do pedido para cliente

### P2 (Futuro)
- [ ] Sistema de cupons de desconto
- [ ] Relatórios de vendas no admin
- [ ] Integração completa com WAHA/WhatsApp
- [ ] App mobile (React Native)

---

## Endpoints da API

### Públicos
- `GET /api/health` - Health check
- `GET /api/settings` - Configurações públicas
- `GET /api/perfumes` - Lista perfumes
- `GET /api/perfumes/{id}` - Detalhes do perfume
- `GET /api/perfumes/{id}/ratings` - Avaliações
- `POST /api/perfumes/{id}/ratings` - Votar
- `GET /api/perfumes/{id}/comments` - Comentários aprovados
- `POST /api/leads` - Criar/atualizar lead
- `POST /api/cart` - Criar carrinho
- `POST /api/auth/register` - Registro de usuário
- `POST /api/auth/login` - Login de usuário

### Checkout
- `POST /api/checkout/calculate` - Calcular totais
- `POST /api/checkout/create-order` - Criar pedido
- `GET /api/checkout/order/{id}` - Detalhes do pedido
- `GET /api/checkout/order/{id}/status` - Status do pagamento
- `POST /api/checkout/webhook/mercadopago` - Webhook MP
- `POST /api/checkout/webhook/cora` - Webhook Cora

### Admin
- `GET /api/admin/dashboard/stats` - Estatísticas
- `GET/POST/PUT/DELETE /api/admin/perfumes` - CRUD perfumes
- `GET /api/admin/leads` - Lista leads
- `GET /api/admin/orders` - Lista pedidos
- `PUT /api/admin/orders/{id}/status` - Atualizar status
- `GET /api/admin/comments` - Lista comentários
- `PUT /api/admin/comments/{id}/approve` - Aprovar
- `PUT /api/admin/comments/{id}/reject` - Rejeitar
- `GET/POST /api/admin/campaigns` - Campanhas
- `POST /api/admin/campaigns/{id}/send` - Enviar campanha
- `GET/PUT /api/admin/settings` - Configurações
- `POST /api/admin/settings/test-*` - Testes de conexão

---

## Tabelas do Banco (Supabase)

1. `perfumes` - Produtos
2. `perfume_ratings` - Avaliações
3. `users` - Clientes
4. `admins` - Administradores
5. `leads` - Visitantes/leads
6. `carts` - Carrinhos
7. `orders` - Pedidos
8. `payments` - Pagamentos
9. `promotions` - Promoções
10. `comments` - Comentários (moderados)
11. `loyalty_levels` - Níveis de fidelidade
12. `loyalty_transactions` - Histórico de pontos
13. `email_campaigns` - Campanhas de email
14. `email_logs` - Logs de envio
15. `settings` - Configurações globais
16. `chat_history` - Histórico do chatbot
