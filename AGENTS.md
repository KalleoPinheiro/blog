<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project structure

Static personal blog. Posts are MDX files; merging a PR publishes them. There
is no database, CMS, auth, or curation pipeline. That system is archived at
the git tag `legacy-curation`.

For commands, coverage, and the git workflow, see `CLAUDE.md`. For how a post
is written, see `README.md`.

### Top-level layout

```text
content/posts/     YYYY-MM-DD-slug.mdx (the only published body)
content/social/    optional linkedin.md and x-thread.md, not rendered
content/sources.yml  external radar feeds, not read by the site
src/app/           App Router pages, sitemap, robots, RSS, OG images
src/components/    thin wrappers over @still-void/ui
src/lib/           content schema, loader, SEO, RSS, site config
scripts/           content validation and the link check
e2e/               Playwright
functions/         Cloudflare Pages Functions (only POST /csp-report)
__tests__/         Vitest
```

### Content rules

- Frontmatter is `src/lib/content/schema.ts`. The filename date and slug must
  match. `status: draft` exists only outside production (`pnpm dev`): every
  production build (`NODE_ENV=production`), Cloudflare Pages previews
  included, leaves drafts out of pages, sitemap and RSS.
- Do not set a post's body anywhere except the MDX file. Do not reintroduce a
  database to store posts.
- `src/lib/site.ts` is the only public URL. Do not read it from the environment.
- New visual styling for the public blog belongs in `@still-void/ui`, not in
  `globals.css`. Components that render a link use the library's recipes
  around `next/link` (`PostCard`, `FeaturedCard`, `Header`, `Footer`).
  `globals.css` only aliases `--sv-*` and defines the code-token palette
  (`--tok-*`).

### `src/lib` vs components

- `src/lib/content/` is the content core: schema, load, toc, rss, seo, render.
- `src/components/` is presentation. It consumes the `Post` card shape from
  `src/lib/posts.ts`.

## Linear + GitHub workflow (multi-project orchestration)

Updated 2026-12-18. This blog is one of the owner's products orchestrated in a single Linear workspace
("Task board", slug `estomasystech`) with **one team: Dev (key `DEV`)** — issue IDs are `DEV-N`.

- Linear project for this repo: **Blog**, under the initiative **Presença e conteúdo**.
  Sibling projects: `estomasystech` and `still-void` (initiative **Produtos próprios**), with repo
  labels `repo:estomasystech` and `repo:still-void`.
- Every task for this repo carries labels `repo:blog` and a `tipo:*` label
  (`tipo:conteudo` for posts, `tipo:bug`, `tipo:feature`, `tipo:chore`, `tipo:pesquisa`).
- GitHub Issues sync: this repo is one-way on creation (GitHub → Linear); updates sync both ways.
  The team's default/two-way repo is `estomasystech`, so open blog issues **here on GitHub** — they
  appear in Linear automatically. Do not create blog tasks directly in Linear expecting a GitHub mirror.
- Branches/PRs reference the Linear issue ID (e.g. `dev-123-slug`, `Fixes DEV-123`).
- Cycles are 1 week, shared across all projects; the owner's focus view is `Minha semana` in Linear.
- Content curation: weekly (Mondays) candidate themes come from the owner's Obsidian second brain
  (repo `obsidian-notes`, folder `segundo-cerebro/`). Posts are drafted as `status: draft` MDX and
  only published (merged) after the owner's explicit approval; the LinkedIn version is shown in full
  before publishing. Never publish on your own.

## Memória compartilhada — segundo cérebro (Obsidian)

A memória compartilhada entre agentes/LLMs deste projeto vive no vault unificado
**`KalleoPinheiro/obsidian-notes`** (repositório privado no GitHub:
<https://github.com/KalleoPinheiro/obsidian-notes>), não neste repositório nem na
memória interna de cada ferramenta. A referência primária é o **repositório** —
agentes podem rodar em máquinas remotas, CI ou outros ambientes sem clone local.

- **Acesso:** clone o repositório se não houver clone local; rode
  `git pull --rebase` antes de ler ou escrever e faça push ao terminar.
  No desktop do Kalléo o clone fica em `C:\Users\Cliente\Projects\obsidian-notes`,
  mas não assuma que esse caminho existe no seu ambiente.
- **Antes de escrever no vault:** leia o `AGENTS.md` da raiz do vault (contrato
  de zonas de escrita, schemas e segurança).
- **Antes de trabalhar neste projeto:** leia o hub `wiki/projects/blog.md` e as
  últimas entradas do diário `wiki/team/` no vault.
- **Depois de trabalho relevante:** atualize o hub `wiki/projects/blog.md`
  (estado atual, decisões, próximos passos); registre decisões como nota
  `type: decision` em `wiki/` referenciando o hub; devlogs de marcos e
  aprendizados reutilizáveis vão para `wiki/` / `wiki/concepts/`; e acrescente
  1 linha ao diário `wiki/team/YYYY-MM-DD.md` no formato
  `- HH:MM | <agente> | <área> | <resultado> | <commit/arquivo>`.
- **Sem acesso ao vault?** Se você não tiver acesso ao repositório privado,
  registre a atualização pendente (texto do hub + linha de diário) na descrição
  do PR deste projeto — nunca descarte a atualização.
- **Nunca:** escrever em `segundo-cerebro/**` (zona exclusiva do Krypto,
  somente leitura para os demais agentes); duplicar tarefas do Linear no vault
  (tarefas vivem no Linear, team Dev — o vault só referencia IDs `DEV-N`);
  commitar segredos ou dados de paciente/cliente; despejar transcrição de
  sessão — a memória é destilada (decisões, estado, aprendizados).
- **Commits no vault:** prefixo `docs(wiki): ...`; `git pull --rebase` antes de
  editar; nunca force-push; mudanças estruturais via branch + PR.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
