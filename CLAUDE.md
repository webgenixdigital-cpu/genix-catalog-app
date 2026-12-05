# Genix Catalog — manual do projeto

> Leia este arquivo inteiro antes de qualquer tarefa. Em caso de dúvida, pergunte antes de mudar.

## 1. O que é

SaaS brasileiro (pt-BR) de catálogos digitais: um "cartão de visitas avançado" que termina num pedido,
agendamento ou orçamento pronto no WhatsApp. Produto da Genix (Web Genix Digital). Dono do produto: Leonardo,
que prefere trabalhar em etapas, com aprovação antes de seguir.

- Venda pela landing `genixcatalog.app.br` (projeto separado). Catálogo público em `<slug>.genixcatalog.app.br`.
- Proposta completa do produto: documento "Genix Catalog: estrutura por segmentos" (Claude Docs).

## 2. Linhas e regras (respeitar sempre)

| Linha | Público | Mensal | Anual |
|---|---|---|---|
| Genix Beauty | beleza, estética, barbearia | R$ 27,99 | R$ 279,90 |
| Genix Vitrine | até 30 produtos | R$ 47,99 | R$ 479,90 |
| Genix Atacado | representantes e atacadistas | R$ 197,99 | R$ 1.979,90 |
| Genix Pro | autônomos, liberais, corretores | R$ 27,99 | R$ 279,90 |

- Sem taxa de cadastro. A conta nasce com **7 dias de acesso ao painel** para montar o catálogo; depois, o painel só
  volta a editar com assinatura paga. Os dados nunca são apagados.
- A **prévia é sempre grátis** (marca d'água, `noindex`). O link público só abre com assinatura `active`.
- Exibição dos itens: lista, cards com foto ou cards sem foto, em todas as linhas.
- Fotos: 1 por item; perfil **corretor de imóveis** (Genix Pro) até 5 por imóvel. Vitrine até 30 itens.
  Os limites valem também no banco (trigger `check_item_rules`).
- Botões de contato circulares numa linha só, com rolagem lateral; só aparecem os preenchidos.
- Beauty: catálogo puro agenda pelo WhatsApp; integração opcional com o Genix Agenda (etapa 4).
- Atacado: cliente anexa PDF, equipe Genix devolve em até 1 dia útil, até 3 ajustes, depois edição própria (etapa 4).
- Domínio próprio só com a administração do domínio transferida para a Genix.

## 3. Stack (mesma do Genix Agenda; não mudar sem aprovação)

Next.js 14.2 (App Router, `src/`), React 18, TypeScript strict, Tailwind 3, Supabase (Postgres + RLS + Auth + Storage)
com `@supabase/ssr`, sonner, lucide-react. Pagamentos: Asaas (Pix e cartão), etapa 3. Hospedagem: Vercel.

Comandos: `npm run dev` · `npx tsc --noEmit` · `npm run lint` · `npm run build`. Antes de todo commit: `tsc` e `lint` sem erros.

## 4. Segurança

- Campos de cobrança (`subscription`, `trial_ends_at`, `paid_until`, ids do Asaas), `slug`, `line` e `owner_id` são
  protegidos pelo trigger `protect_billing_fields`: o navegador nunca altera. Só o servidor (service role) muda.
- Leitura pública só pela função `public_catalog(slug)`, que devolve apenas campos de exibição.
- `SUPABASE_SERVICE_ROLE_KEY` só no servidor; nunca importar `lib/supabase/admin.ts` em componente `"use client"`.
- Fotos no bucket público `catalog-photos/<catalog_id>/...`; PDFs no bucket privado `catalog-pdfs`.

## 5. Variáveis de ambiente

| Variável | Onde |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador + servidor |
| `SUPABASE_SERVICE_ROLE_KEY` | só servidor |

## 6. Domínios

- `subdomainOf()` em `lib/catalog.ts`: `<slug>.genixcatalog.app.br` → rewrite para `/c/<slug>` (middleware).
- Local: `http://<slug>.localhost:3000`.
- Na Vercel é preciso o domínio curinga `*.genixcatalog.app.br` (exige DNS do domínio na Vercel).
- Subdomínios reservados: lista `RESERVED_SLUGS` (código) e tabela `reserved_slugs` (banco). Manter as duas iguais.

## 7. Etapas da publicação

1. Contas, painel, 7 dias grátis e prévia **(esta base)**
2. Catálogo público no subdomínio + domínio na Vercel
3. Assinatura Asaas liberando o link sozinha
4. PDF do Atacado e integração com o Genix Agenda
