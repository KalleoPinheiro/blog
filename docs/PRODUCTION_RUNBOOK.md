# Produção

O site é um export estático (`output: "export"`) de `main`, servido pelo
**Cloudflare Pages**. Não há Supabase, cron, servidor Node nem variável de
ambiente da aplicação.

## Histórico de hospedagem

- **Até dezembro de 2026: Vercel.** Em 18/12/2026 a conta Vercel foi
  bloqueada até 04/01/2027 (DEV-241). Em 19/12/2026 o dono decidiu sair da
  Vercel: o blog é estático e o Cloudflare Pages serve site estático sem
  custo. As seções sobre a Vercel abaixo ficam como registro até o projeto
  ser desligado lá.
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
previews: o build roda com `NODE_ENV=production` e sem `VERCEL_ENV`. Para ler
um rascunho, use `pnpm dev`.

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

A troca de DNS para o Pages (Custom domains → Set up a custom domain) é passo
manual do dono, depois de conferir o deploy de teste em `*.pages.dev`. O
repositório não altera DNS.

### Vercel (registro, até o desligamento)

A **Deployment Protection** do deployment de produção (Settings → Deployment
Protection) precisava ficar desligada. Com ela ligada, o site público pedia
login da Vercel e o leitor não entrava.

## Limpeza do deploy anterior

O código em `main` antes da remoção da curadoria usava Postgres (Supabase),
auth, Web Push, Telegram, rotinas e chaves de LLM. Pode sair:

- Na Vercel, apagar as environment variables que sobraram: `DATABASE_URL`,
  `AUTH_SECRET`, `AUTH_ADMIN_EMAIL`, `AUTH_ADMIN_PASSWORD`, `ROUTINES_API_KEY`,
  `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CMS_STORAGE_BUCKET`,
  `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`,
  `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `ANTHROPIC_API_KEY`,
  `CLAUDE_CODE_OAUTH_TOKEN`, `SITE_URL` e qualquer `ROUTINE_*`.
- Pausar ou apagar o projeto Supabase. Os dados da curadoria e do CMS não são
  mais lidos. A tag `legacy-curation` guarda o código, não o banco.
- Remover um cron da Vercel, se ainda existir um disparando `/api/routines/*`.
  O workflow `.github/workflows/routines-daily.yml` saiu do repositório.
- Depois que o DNS apontar para o Pages: desligar o projeto na Vercel.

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
