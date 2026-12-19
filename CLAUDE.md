# CLAUDE.md

Guidance for working in this repository.

## Before You Start

Read `AGENTS.md` for the layout. Next.js 16 has breaking changes — check
`node_modules/next/dist/docs/` before writing code.

## Architecture

Static MDX blog. Content flows from `content/posts/YYYY-MM-DD-slug.mdx`
through the Zod schema in `src/lib/content/schema.ts` into the App Router.
Publishing is merging the PR. Drafts are hidden in production.

There is no database and no required environment variable. The public URL is
`https://blog.kalleopinheiro.com.br` in `src/lib/site.ts`.

Hosting is Cloudflare Pages: `output: "export"` writes `out/`, security
headers live in `public/_headers`, and `functions/csp-report.ts` is the only
Pages Function. Pages is the only host; see `docs/PRODUCTION_RUNBOOK.md`.
The Vercel deny rules below stay as a guardrail until the owner deletes the
old project (issue #200).

The previous curation pipeline, CMS, and Postgres app are on the git tag
`legacy-curation`. Do not resurrect them unless asked.

`content/sources.yml` and `content/social/` are not rendered.

## Core Engineering Principles

- **YAGNI:** implement only what was asked.
- **DRY:** reuse the content loader and the site config. Don't parse MDX in a second place.
- **SOLID:** schema, load, render, and pages stay separate.
- **Simplicity:** early returns, small functions.
- **Strict typing:** no `any`. Prefer immutable data.
- **Side effects:** reading the content directory is the only I/O on the request path, and it happens at build time.

## Test-Driven Development (TDD)

- **TDD is mandatory:** tests before behavior (Red → Green → Refactor).
- **AAA:** Arrange, Act, Assert.
- **BDD names:** `describe('Dado [context]', () => { it('Deve [behavior] quando [condition]', ...) })`.
- **Isolate units:** schema and RSS tests don't need the dev server. The real
  `rsc-mental-model` post is asserted from disk so the migration can't rot.

## Agent guardrails

`.claude/settings.json` denies, for any agent session in this repo: pushing
to `main` by name (directly or forced), force-pushing at all (`--force`, `-f`,
`+` refspecs and `--mirror`), deleting tags (the `legacy-curation` tag
included) or remote branches (`--delete`, `-d`, `:ref` and `--prune`),
merging a PR with `gh`, Vercel commands that change env, domains, the
project, or production (also through a runner such as `npx` or `pnpm dlx`),
and reading or editing `.env*` with Claude Code's file tools. Merging,
deleting remote branches and the Vercel panel stay with the owner. Use
`--force-with-lease` on your own branch after a rebase; it is not blocked.

These rules match the command text, not the ref Git resolves: a bare
`git push` while `main` is checked out is not caught, so always work on your
own branch. They are a guardrail for Claude Code's own tools, not access
control. Branch protection on GitHub for `main`, a tag ruleset for
`legacy-curation` and the Vercel team's permissions are what actually keep
`main`, the tag and production safe. Keep real secrets out of the agent's
workspace: the `.env*` rules do not stop the shell from reading a file.

Spec work uses `.specs/` (tlc-spec-driven). The old speckit skills and
`.specify/` were removed; their history is in git.

## Verification skill

`.claude/skills/verify/` is how a change is proven done before an agent says
so or asks for a merge. It runs `pnpm test:ci`, then `pnpm smoke:out`, which
reads the static export in `out/` and checks the home, every published post,
that no `status: draft` post has a page or appears in the home, RSS, sitemap,
`llms.txt` or search index, the RSS feed, the sitemap, `robots.txt`, and that
`out/_headers` matches `public/_headers`. If the PR has a Cloudflare Pages
preview URL (the `cloudflare-workers-and-pages` bot comment), it also runs
`pnpm check:links` and `pnpm check:headers <url>` against that URL; the latter
requires every header of the `/*` block of `public/_headers`, exact name and
full value, read from that file. No Pages deploy,
preview included, renders a draft, so the skill never claims one is visible.
The report labels each claim as proven, tested or assumed.

## Agent-opened PRs

Every PR an agent opens in this repo is followed through GitHub's events (CI
checks, reviews, CodeRabbit comments) until it is green: subscribe to the PR's
activity when the harness offers it, otherwise watch `gh pr checks <n>` and
the PR's reviews and comments. Fix failing checks and answer review comments
on the PR branch. The agent never merges: merging stays with the owner. The
same applies to Dependabot PRs an agent is asked to handle (rebase, fix CI,
answer CodeRabbit): follow them to green, then hand the merge to the owner.

## Git Workflow & Conventions

- **GitHub Flow.** Don't commit straight to `main`.
- **Branch:** `dev-<n>-<slug>`, named after the Linear issue `DEV-<n>` (see
  AGENTS.md), from latest `main` (`git fetch origin main` first). The PR cites
  the issue too.
- **Before push:** `git fetch origin main && git rebase origin/main`, re-run tests, then push (`--force-with-lease` after a rebase).
- **Commits:** `feat:`, `fix:`, `chore:`, `test:`, `refactor:`, `docs:`.

## Execution Protocol

1. Branch from latest `main`.
2. Write the test skeleton (TDD, BDD, AAA).
3. Implement the minimum that passes.
4. Refactor for the principles above.
5. `pnpm lint`, `pnpm content:validate`, `pnpm test:coverage`.
6. Rebase on `main`, re-verify, push.

## Build, Lint, Format

**Package manager:** pnpm (exclusive).

```bash
pnpm install
pnpm dev
pnpm build          # validates content, then next build
pnpm start          # wrangler pages dev out (needs pnpm build)
pnpm lint           # Biome
pnpm format
pnpm lint:md
pnpm format:md
pnpm typecheck
pnpm content:validate
pnpm test
pnpm test:coverage  # 85% lines/functions/statements, 75% branches
pnpm test:e2e
pnpm check:links    # needs pnpm start
pnpm smoke:out      # reads out/, needs pnpm build
pnpm check:headers <url>  # /* headers of public/_headers on a deploy
```

Biome uses 2-space indentation. Markdown fences must declare a language
(markdownlint MD040). Tooling docs under `.claude/` are ignored.

No `DATABASE_URL`. Tests do not need Postgres.

## Project Setup Notes

- **TypeScript:** strict. Alias `@/*` → `src/*`.
- **React:** 19. React Compiler is on — don't add manual memoization.
- **Design system:** `@still-void/ui`. New public-blog styling goes upstream.
- **CI:** lint, markdown, content validation, coverage, build, typecheck, link check. See `.github/workflows/ci.yml`.
