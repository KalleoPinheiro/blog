# Produção

O site é um export estático (`output: "export"`) de `main`, servido pelo
**Cloudflare Pages**. Não há Supabase, cron, servidor Node nem variável de
ambiente da aplicação.

## Histórico de hospedagem

- **Até dezembro de 2026: Vercel.** Em 18/12/2026 a conta Vercel foi
  bloqueada até 04/01/2027 (DEV-241). Em 19/12/2026 o dono decidiu sair da
  Vercel: o blog é estático e o Cloudflare Pages serve site estático sem
  custo. O vínculo com a Vercel foi retirado; ver "Desligamento da hospedagem
  anterior".
- **Desde DEV-241: Cloudflare Pages.** O `next build` gera `out/`. Os
  security headers que o `headers()` do `next.config.ts` mandava estão em
  `public/_headers`. O `POST /csp-report` virou uma Pages Function em
  `functions/csp-report.ts`.

## Projeto no Cloudflare Pages

Workers & Pages → Create → Pages → Connect to Git → `KalleoPinheiro/blog`.

| Campo                  | Valor                                             |
| ---------------------- | ------------------------------------------------- |
| Production branch      | `main`                                            |
| Framework preset       | `None` (não use o preset Next.js: ele espera SSR) |
| Build command          | `pnpm build`                                      |
| Build output directory | `out`                                             |
| Root directory         | vazio (raiz do repo; é onde fica `functions/`)    |

Variáveis de **build** (Settings → Variables and Secrets), sem segredo:

| Variável       | Valor    | Por quê                                                   |
| -------------- | -------- | --------------------------------------------------------- |
| `NODE_VERSION` | `24`     | o build image v3 usa Node 18 por padrão; o CI usa 24      |
| `PNPM_VERSION` | `11.9.0` | o build image não lê o `packageManager` do `package.json` |

Rascunhos (`status: draft`) não aparecem em nenhum deploy do Pages, nem nos
previews: todo build roda com `NODE_ENV=production`, e a regra de rascunho
depende só disso. Para ler um rascunho, use `pnpm dev`.

Deploy manual, sem integração Git (precisa de `wrangler login`):

```bash
pnpm build
pnpm exec wrangler pages deploy out --project-name <projeto> --branch <branch>
```

Rodado da raiz do repo, o `wrangler` também publica `functions/`. Um branch
que não é o de produção vira preview em `<branch>.<projeto>.pages.dev`.

## Servir o export localmente

```bash
pnpm build
pnpm start   # wrangler pages dev out, em http://localhost:3000
```

O `wrangler pages dev` aplica `_headers`, URLs sem `.html`, `404.html` e a
Function, como o Pages. O e2e e o `check:links` usam esse servidor.

## DNS e acesso público

O site público é `https://blog.kalleopinheiro.com.br`. O domínio
`blog.kalleopinheiro.dev` não existe.

O repositório não altera DNS. `blog.kalleopinheiro.com.br` é um CNAME para o
alvo `*.pages.dev` do projeto, cadastrado em Custom domains no Pages. É o
único registro do blog na zona, que continua no provedor atual.

- Não mexer: `coolify.` e `estomasystech.` (registros A para a VPS) nem os
  registros de e-mail transacional (mail, Resend, DMARC).
- Não migrar nameservers nem a zona inteira para o Cloudflare.

Não há rollback para outra hospedagem: o Pages é o único host.

## Desligamento da hospedagem anterior

Registro das decisões do dono, de dezembro de 2026 (issue #200, DEV-226). O
código em `main` antes da remoção da curadoria usava Postgres (Supabase),
auth, Web Push, Telegram, rotinas e chaves de LLM; nada disso roda mais.

Decidido:

- **Retirar o vínculo com a Vercel.** O Git já foi desconectado do projeto. O
  projeto é apagado, não mantido como rollback.
- **Não exportar as variáveis antigas.** As environment variables da era do
  pipeline (`DATABASE_URL`, `AUTH_*`, `ROUTINES_API_KEY`, `SUPABASE_*`,
  `CMS_STORAGE_BUCKET`, `*VAPID*`, `TELEGRAM_*`, `ANTHROPIC_API_KEY`,
  `CLAUDE_CODE_OAUTH_TOKEN`, `SITE_URL`, `ROUTINE_*`) acabam com o projeto.
  Nenhuma foi copiada para o Pages: a aplicação não tem variável de ambiente.
- **Revogar os tokens na origem.** As credenciais dessas variáveis são
  revogadas em cada provedor, não só apagadas do painel.
- **Supabase: nada a pausar.** Não havia projeto no Supabase para pausar
  (confirmado pelo dono em 19/12/2026). A tag `legacy-curation` guarda o
  código da era do banco.
- **Sem cron.** O workflow `.github/workflows/routines-daily.yml` saiu do
  repositório e não há rota `/api/routines/*` (isto o repositório comprova).

Apagar o projeto, revogar os tokens e pausar o Supabase acontecem nos painéis
e só o dono confirma. O repositório não verifica esses passos: a confirmação
fica na issue #200, que fecha quando os três estiverem feitos.

## Conferir depois do deploy

- `https://blog.kalleopinheiro.com.br/` abre sem login.
- `/posts/rsc-mental-model` mostra o texto.
- `/sitemap.xml`, `/robots.txt`, `/rss.xml` e
  `/posts/rsc-mental-model/opengraph-image/post` respondem.
- O RSS traz o corpo do artigo (`content:encoded`), não só o excerpt.
- `curl -sI https://blog.kalleopinheiro.com.br/` traz os sete headers do bloco
  `/*` de `public/_headers`.
- `/rss.xml` responde `application/rss+xml`; a imagem OG responde `image/png`.
- `curl -s -o /dev/null -w '%{http_code}' -X POST .../csp-report` dá `204`.
