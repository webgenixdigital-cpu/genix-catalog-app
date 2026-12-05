# Genix Catalog

Plataforma de catálogos digitais da Genix: o cliente monta o catálogo no painel, vê a prévia grátis e publica o link
`<nome>.genixcatalog.app.br` com a assinatura ativa.

## Rodar localmente

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha com as chaves do projeto Supabase `genix-catalog`.
3. Rode `supabase/migrations/001_base.sql` no SQL Editor do Supabase.
4. `npm run dev` e abra `http://localhost:3000`. Um catálogo ativo abre em `http://<slug>.localhost:3000`.

Regras do produto e padrões do código: [CLAUDE.md](CLAUDE.md).
