# PRD - Portal de Perfumes de Luxo - Imports Every Time

## Problema Original
Criar uma nova página para importseverytime.com destinada à venda de perfumes de luxo, inspirada na estética da Chanel e elementos de fragrâncias do Fragrantica.

## Última Atualização: 23/02/2026 - 21:55

---

## ✅ O QUE FOI IMPLEMENTADO NESTA SESSÃO

### 1. Correção de Layout da HomePage (P0)
- ✅ Ajustado tamanho do logo e espaçamento na seção Hero
- ✅ Botões "Explorar Coleção" e "Comparar Fragrâncias" agora visíveis em 100% de zoom
- ✅ Testado em viewport 1920x1080

### 2. Sistema de Cupons de Desconto (Completo)
- ✅ Modelo `Coupon` e `CouponUsage` no banco de dados
- ✅ API de validação de cupons (`/api/coupons/validate`)
- ✅ CRUD de cupons no admin (`/api/admin/coupons`)
- ✅ Página de gerenciamento de cupons no painel admin
- ✅ Suporte a desconto em porcentagem ou valor fixo
- ✅ Controle de uso máximo, validade e compra mínima

### 3. Relatórios de Vendas e Leads
- ✅ API de relatórios de vendas (`/api/admin/reports/sales`)
- ✅ API de relatórios de leads (`/api/admin/reports/leads`)
- ✅ Página de relatórios no painel admin
- ✅ Métricas: Total de Pedidos, Receita Total, Ticket Médio
- ✅ Produtos mais vendidos, vendas por forma de pagamento
- ✅ Filtro por período (dia, semana, mês, ano)

### 4. Integração WhatsApp/WAHA
- ✅ Modelo `WhatsAppMessage` para log de mensagens
- ✅ `WAHAService` para envio de mensagens
- ✅ Templates de mensagem para notificações de pedido
- ✅ Aba "WhatsApp" nas configurações do admin
- ✅ Campos: URL da API, Nome da Sessão, API Key
- ✅ Botões "Verificar Status" e "Enviar Teste"
- ✅ API para status e teste (`/api/admin/whatsapp/status`, `/test`)

### 5. Página de Rastreamento de Pedidos
- ✅ Modelo `OrderTracking` para histórico de rastreamento
- ✅ API pública de rastreamento (`/api/orders/{id}/track`)
- ✅ API admin para adicionar updates (`/api/admin/orders/{id}/tracking`)
- ✅ Página `/rastrear` para o cliente
- ✅ Barra de progresso visual do status
- ✅ Histórico de movimentação com localização

### 6. Registro de Rotas no Backend
- ✅ `extra_router` criado em `routes/extra_routes.py`
- ✅ Exportação adicionada em `routes/__init__.py`
- ✅ Router registrado no `server.py`
- ✅ Migração Alembic aplicada para novas tabelas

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
- [ ] Implementar fluxo completo de checkout com Mercado Pago e Cora
- [ ] Upload dos certificados do Cora para produção
- [ ] Configurar chave da API Resend
- [ ] Lógica do clube de fidelidade no frontend (exibição de pontos, benefícios)
- [ ] Envio automático de notificações WAHA quando pedido mudar de status

### P2 (Futuro)
- [ ] Configuração de servidor SMTP personalizado completa
- [ ] Campanhas de email marketing funcionais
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
17. `coupons` - Cupons de desconto (NOVO)
18. `coupon_usages` - Uso de cupons (NOVO)
19. `whatsapp_messages` - Log de mensagens WhatsApp (NOVO)
20. `order_trackings` - Histórico de rastreamento (NOVO)

---

## Novas APIs Implementadas

### Cupons
- `POST /api/coupons/validate` - Validar cupom (público)
- `GET /api/admin/coupons` - Listar cupons
- `POST /api/admin/coupons` - Criar cupom
- `PUT /api/admin/coupons/{id}` - Atualizar cupom
- `DELETE /api/admin/coupons/{id}` - Deletar cupom
- `PUT /api/admin/coupons/{id}/toggle` - Ativar/desativar cupom

### Relatórios
- `GET /api/admin/reports/sales` - Relatório de vendas
- `GET /api/admin/reports/leads` - Relatório de leads

### Rastreamento de Pedidos
- `GET /api/orders/{id}/track` - Rastrear pedido (público)
- `POST /api/admin/orders/{id}/tracking` - Adicionar update de rastreamento

### WhatsApp/WAHA
- `GET /api/admin/whatsapp/status` - Status da conexão WAHA
- `POST /api/admin/whatsapp/test` - Enviar mensagem de teste
- `GET /api/admin/whatsapp/messages` - Histórico de mensagens
