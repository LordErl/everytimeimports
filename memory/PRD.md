# PRD - Portal de Perfumes de Luxo - Imports Every Time

## Problema Original
Criar uma nova página para importseverytime.com destinada à venda de perfumes de luxo, inspirada na estética da Chanel e elementos de fragrâncias do Fragrantica.

## Última Atualização: 24/02/2026 - 01:15

---

## ✅ O QUE FOI IMPLEMENTADO (SESSÃO ATUAL - 24/02)

### 1. Dashboard de Analytics Avançado
- ✅ Página `/admin/analytics` com métricas completas
- ✅ KPIs principais: Receita Total, Total de Pedidos, Ticket Médio, Taxa de Abandono
- ✅ Seção de Clientes: Novos clientes, Novos leads, Taxa de conversão
- ✅ Programa de Fidelidade: Pontos emitidos/resgatados, distribuição por nível
- ✅ Funil de Marketing: Carrinhos criados, com itens, pedidos concluídos, cupons usados, recuperados
- ✅ Top 10 Produtos mais vendidos
- ✅ Gráfico de vendas por dia
- ✅ Seletor de período (hoje, ontem, semana, mês, trimestre, ano)

### 2. Sistema de Recuperação de Carrinhos Abandonados
- ✅ Página `/admin/abandonados` completa
- ✅ Estatísticas: Total abandonados, não notificados, já notificados, notificações enviadas, recuperados
- ✅ Filtros: Status, email, telefone, valor mínimo/máximo
- ✅ Configurações: Prazo de abandono (horas), canais de notificação (Email/WhatsApp), cupom padrão
- ✅ Tabela de carrinhos com seleção individual e em lote
- ✅ Modal de criação de notificações em lote
- ✅ Modal de detalhes do carrinho
- ✅ API `/api/admin/abandoned-carts` com paginação e filtros
- ✅ API `/api/admin/abandoned-carts/stats` com estatísticas
- ✅ API `/api/admin/settings/abandonment` para configurações

### 3. Campanhas de Email Marketing
- ✅ Página `/admin/campanhas` completa
- ✅ Estatísticas: Total de campanhas, enviadas, total enviados, rascunhos
- ✅ Tabela de campanhas com status (Rascunho/Enviada/Cancelada)
- ✅ Modal de criação com:
  - Nome da campanha
  - Assunto do email
  - Público alvo (Todos, Leads, Clientes, Newsletter)
  - Editor HTML
  - Preview do email
  - Templates prontos (Boas-vindas, Promoção, Novidades)
- ✅ Ação de envio em massa

### 4. Relatórios Avançados
- ✅ Página `/admin/relatorios` refatorada
- ✅ Abas: Vendas, Leads, Produtos, Pagamentos
- ✅ Tab Vendas: KPIs, pedidos por status, vendas diárias com gráfico
- ✅ Tab Leads: Total, novos, inscritos, taxa de conversão, por fonte, por dia
- ✅ Tab Produtos: Top produtos mais vendidos com receita
- ✅ Tab Pagamentos: Vendas por forma de pagamento (PIX, Cartão, Boleto)
- ✅ Exportação CSV para todas as tabelas
- ✅ Seletor de período
- ✅ API `/api/admin/reports/sales` implementada
- ✅ API `/api/admin/reports/leads` implementada

### 5. Gerenciamento do Programa de Fidelidade
- ✅ Página `/admin/fidelidade` completa
- ✅ Estatísticas por nível (Platinum, Gold, Silver, Bronze)
- ✅ Configuração dos níveis:
  - Pontos mínimos
  - Desconto percentual
  - Multiplicador de pontos
- ✅ Edição inline de cada nível
- ✅ Tabela de clientes com pontos
- ✅ Modal para adicionar pontos manualmente
- ✅ API `/api/admin/users` com informações de fidelidade
- ✅ API para adicionar pontos pelo admin

### 6. Refatoração do AdminPage.jsx
- ✅ Arquivo reduzido de 2877 para 2176 linhas
- ✅ Componentes extraídos para `/app/frontend/src/components/admin/pages/`:
  - `AnalyticsDashboard.jsx`
  - `AbandonedCartsPage.jsx`
  - `CampaignsPage.jsx`
  - `ReportsPage.jsx`
- ✅ Index de exportação centralizado

---

## ✅ O QUE FOI IMPLEMENTADO (SESSÃO ANTERIOR)

### 1. Checkout Completo com Mercado Pago e Cora
- ✅ Página `/checkout` com wizard de 3 etapas (Revisão → Entrega → Pagamento)
- ✅ Revisão do carrinho com imagens, quantidades e preços
- ✅ Campo de cupom de desconto integrado
- ✅ Formulário de entrega com busca automática de CEP (ViaCEP)
- ✅ Seleção de gateway (Mercado Pago, Cora)
- ✅ Métodos de pagamento: PIX, Cartão de Crédito, Boleto
- ✅ QR Code PIX na confirmação
- ✅ Pontos de fidelidade calculados e exibidos
- ✅ Integração completa com carrinho existente

### 2. Notificações Automáticas WAHA (WhatsApp)
- ✅ `NotificationService` para envio automático
- ✅ Notificações em TODAS as mudanças de status:
  - Pagamento Confirmado (paid)
  - Em Preparação (processing)
  - Enviado (shipped)
  - Entregue (delivered)
  - Cancelado (cancelled)
- ✅ Templates personalizados para cada status
- ✅ Log de mensagens no banco de dados
- ✅ Integração com endpoint de atualização de status do admin

### 3. Exibição de Pontos de Fidelidade no Frontend
- ✅ Página `/perfil` do cliente com:
  - Card de Nível (Bronze/Prata/Ouro/Platina)
  - Card de Pontos com valor equivalente em R$
  - Card de Total em Compras
  - Barra de progresso para próximo nível
  - Benefícios de cada nível
  - Histórico de transações de pontos
- ✅ Níveis inicializados automaticamente no startup
- ✅ API `/api/loyalty/levels` funcionando

### 4. Campanhas de Email com SMTP do Google
- ✅ Aba "E-mail" nas configurações do admin com:
  - Seleção de provedor (Resend ou SMTP)
  - Campos: Host (smtp.gmail.com), Porta (587), Usuário, Senha
  - E-mail e Nome do Remetente
  - Botão "Enviar E-mail de Teste"
- ✅ `EmailService` com suporte a SMTP personalizado
- ✅ Templates HTML para campanhas

### 5. Correções e Melhorias
- ✅ Bug fix: Rotas de fidelidade movidas para o final do server.py
- ✅ Inicialização automática dos níveis de fidelidade no startup
- ✅ Botão "Finalizar Compra" no carrinho leva para /checkout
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
├── models.py          # Modelos SQLAlchemy (22 tabelas)
├── routes/
│   ├── admin_routes.py    # Rotas administrativas
│   ├── checkout_routes.py # Checkout e pagamentos
│   └── extra_routes.py    # Cupons, relatórios, WAHA
├── services/
│   ├── mercadopago_service.py  # Integração Mercado Pago
│   ├── cora_service.py         # Integração Banco Cora
│   ├── email_service.py        # Resend + SMTP
│   ├── loyalty_service.py      # Clube de fidelidade
│   ├── waha_service.py         # WhatsApp WAHA
│   └── notification_service.py # Notificações automáticas
├── alembic/           # Migrações do banco
└── .env               # Configurações (Supabase, MP, Cora, etc.)
```

### Frontend (React + Tailwind)
```
/app/frontend/src/
├── pages/
│   ├── HomePage.jsx        # Página principal
│   ├── CatalogPage.jsx     # Catálogo
│   ├── ProductPage.jsx     # Produto + Comentários
│   ├── ComparePage.jsx     # Comparador
│   ├── CheckoutPage.jsx    # Checkout completo
│   ├── ProfilePage.jsx     # Perfil + Fidelidade
│   ├── OrderTrackingPage.jsx # Rastreamento
│   └── AdminPage.jsx       # Admin (refatorado)
├── components/
│   ├── admin/pages/        # Páginas admin refatoradas
│   │   ├── AnalyticsDashboard.jsx
│   │   ├── AbandonedCartsPage.jsx
│   │   ├── CampaignsPage.jsx
│   │   ├── ReportsPage.jsx
│   │   └── index.js
│   ├── ui/                 # Componentes Shadcn
│   └── custom/             # Componentes customizados
└── lib/
    └── api.js              # API client atualizada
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
- [ ] Testar checkout em produção com Mercado Pago
- [ ] Configurar servidor WAHA real para notificações WhatsApp
- [ ] Configurar SMTP do Google com credenciais reais
- [ ] Upload dos certificados do Cora para produção
- [ ] Implementar cron job para verificação automática de carrinhos abandonados

### P2 (Futuro)
- [ ] App mobile (React Native)
- [ ] Integração com mais gateways de pagamento
- [ ] A/B testing para campanhas de email
- [ ] Segmentação avançada de público para campanhas

### ✅ Completado Recentemente
- [x] Dashboard de analytics avançado (24/02)
- [x] Sistema de carrinhos abandonados (24/02)
- [x] Campanhas de email marketing em massa (24/02)
- [x] Relatórios avançados com exportação CSV (24/02)
- [x] Gerenciamento de programa de fidelidade (24/02)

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
