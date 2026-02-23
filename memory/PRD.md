# PRD - Portal de Perfumes de Luxo - Imports Every Time

## Problema Original
Criar uma nova página para importseverytime.com destinada à venda de perfumes de luxo, inspirada na estética da Chanel e elementos de fragrâncias do Fragrantica.

## Arquitetura
- **Frontend**: React + Tailwind CSS + shadcn/ui
- **Backend**: FastAPI + Python
- **Database**: MongoDB
- **IA**: Gemini 3 Flash (via emergentintegrations)
- **Integração**: WhatsApp link direto + webhook WAHA

## User Personas
1. **Consumidor de Luxo**: Busca perfumes importados com informações detalhadas sobre notas e acordes
2. **Administrador**: Gerencia produtos, promoções, leads e configurações da loja

## Core Requirements (Implementados)
- [x] Catálogo de perfumes com pirâmide olfativa e acordes
- [x] Carrinho de compras com checkout via WhatsApp
- [x] Sistema de leads automático (fingerprint)
- [x] Chatbot IA integrado ao estoque (Gemini 3 Flash)
- [x] Painel admin completo (CRUD produtos, leads, promoções)
- [x] Autenticação JWT para admin e clientes
- [x] Filtros por gênero, família olfativa, preço
- [x] Sistema de promoções e destaques
- [x] Newsletter

## O que foi implementado (23/02/2026)
### Backend
- API completa com +30 endpoints
- Modelos MongoDB: perfumes, leads, carts, orders, admins, promotions, settings
- Integração IA com Gemini 3 Flash para chatbot
- Sistema de autenticação JWT (admin e usuário)
- Webhook WAHA preparado

### Frontend
- Homepage com hero, destaques e categorias
- Catálogo com filtros avançados
- Página de produto com pirâmide olfativa e acordes
- Carrinho com drawer lateral
- Chatbot flutuante
- Painel admin completo
- Sistema de login/registro

## Backlog P0/P1/P2
### P0 (Urgente)
- Nenhum pendente

### P1 (Próximo Sprint)
- Integração Mercado Pago
- Integração Banco Cora
- Sistema de checkout completo

### P2 (Futuro)
- Sistema de fidelidade/clube de compras
- Campanhas de email marketing para leads
- Sistema de avaliações de produtos
- Múltiplas categorias de produtos (além de perfumes)

## Próximas Tarefas
1. Fornecer chave do Gemini para IA funcionar em produção
2. Configurar integrações de pagamento (Mercado Pago/Cora)
3. Adicionar mais produtos via painel admin
4. Configurar webhook WAHA para integração n8n

## Credenciais Admin
- Email: admin@importseverytime.com
- Senha: admin123456 (mudar em produção)
