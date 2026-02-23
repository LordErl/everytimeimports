# PRD - Portal de Perfumes de Luxo - Imports Every Time

## Problema Original
Criar uma nova página para importseverytime.com destinada à venda de perfumes de luxo, inspirada na estética da Chanel e elementos de fragrâncias do Fragrantica.

## Última Atualização: 23/02/2026

### Novos Recursos Implementados
1. **Logo da marca** inserido no navbar, hero, footer e menu mobile
2. **Citações Diversificadas**:
   - HomePage: Frase de Jean Paul Guerlain (fixa)
   - Demais páginas (ProductPage, Footer, ComparePage, Menu Mobile): Citações aleatórias de famosos sobre perfumes (excluindo Guerlain)
3. **Acordes Coloridos** estilo Fragrantica com cores específicas por tipo de acorde
4. **Sistema de Avaliação Completo**:
   - Avaliações: Amo, Gosto, OK, Não Gosto, Odeio
   - Quando Usar: Inverno, Primavera, Verão, Outono, Dia, Noite
   - Contagem de votos e média de avaliação
5. **Comparador de Fragrâncias** - Permite comparar até 3 perfumes lado a lado com:
   - Imagem, nome, preço, acordes, pirâmide olfativa, avaliações
   - Barra flutuante para gerenciar seleção
   - Botão de comparar em cada card de produto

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
- [x] Catálogo de perfumes com pirâmide olfativa e acordes coloridos
- [x] Sistema de avaliação estilo Fragrantica (5 níveis + 6 momentos)
- [x] Carrinho de compras com checkout via WhatsApp
- [x] Sistema de leads automático (fingerprint)
- [x] Chatbot IA integrado ao estoque (Gemini 3 Flash)
- [x] Painel admin completo (CRUD produtos, leads, promoções)
- [x] Autenticação JWT para admin e clientes
- [x] Filtros por gênero, família olfativa, preço
- [x] Sistema de promoções e destaques
- [x] Newsletter
- [x] Comparador de Fragrâncias (até 3 perfumes lado a lado)
- [x] Citações diversificadas (Guerlain na HomePage, aleatórias nas demais)

## Backlog P0/P1/P2
### P0 (Urgente)
- Nenhum pendente

### P1 (Próximo Sprint)
- Integração Mercado Pago
- Integração Banco Cora
- Sistema de checkout completo
- Sistema de comentários/reviews por texto

### P2 (Futuro)
- Sistema de fidelidade/clube de compras
- Campanhas de email marketing para leads
- Múltiplas categorias de produtos (além de perfumes)
- Integração com Supabase (solicitado pelo usuário)

## Credenciais Admin
- Email: admin@importseverytime.com
- Senha: admin123456 (mudar em produção)
