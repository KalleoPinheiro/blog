---

name: verify
description: Proves a blog change is done before Claude says so - runs `pnpm test:ci`, smoke-checks the static export in `out/` (home, a published post, drafts absent, RSS, sitemap, robots, `_headers`) and, when the PR has a Cloudflare Pages preview URL, checks that preview too. Use before declaring any change ready, before asking the owner to merge, or when asked to "verify", "rode o verify", "prove que terminou". Do NOT use to change tests, to merge, or as a substitute for the CI.
---

# verify

Prova que a entrega terminou. Nenhuma mudança deste repo é declarada pronta sem o
veredito desta skill no relato e no PR.

O blog é um export estático (`output: "export"`) servido pelo Cloudflare Pages em
`https://blog.kalleopinheiro.com.br`. Não existe preview da Vercel. O Pages não
define `VERCEL_ENV`, então **nenhum deploy do Pages, preview incluído, mostra um
post `status: draft`**. Nunca afirme que um rascunho pode ser lido no preview.

## Passos

Rode da raiz do repositório, na branch do PR.

1. **Suíte completa.** `pnpm test:ci` roda lint, markdown, validação de
   conteúdo, cobertura, `pnpm build` (que escreve `out/`) e o E2E do Playwright
   contra `pnpm start` (wrangler servindo `out/`). Se falhar, o veredito é
   REPROVADO: pare e relate a cauda do log.
2. **Smoke do export.** `pnpm smoke:out` lê `out/` sem servidor e confere:
   - `home`: `out/index.html` linka cada post publicado;
   - `post publicado`: existe `out/posts/<slug>.html` para cada publicado;
   - `rascunho ausente`: nenhum post `status: draft` tem página em `out/posts/`
     nem aparece em `index.html`, `rss.xml`, `sitemap.xml`, `llms.txt` ou
     `search-index.json` (sem draft no repo, a checagem sai `SKIP`, não `OK`);
   - `rss`: `out/rss.xml` é um feed e tem item para cada publicado;
   - `sitemap`: toda `<loc>` é absoluta em `site.url` e cada publicado está lá;
   - `robots`: tem `Sitemap: <site.url>/sitemap.xml`;
   - `_headers`: `out/_headers` é idêntico a `public/_headers`.

   Sai com código 1 se algum item der `FAIL`. Os rascunhos vêm do frontmatter,
   não de um slug fixo. Enquanto itera, `pnpm build && pnpm smoke:out` basta;
   o veredito final exige o passo 1 inteiro.
3. **Preview do Cloudflare Pages (se houver).** O bot
   `cloudflare-workers-and-pages` comenta no PR a `Preview URL`:

   ```bash
   PR=$(gh pr view --json number --jq .number)
   PREVIEW=$(gh pr view "$PR" --json comments \
     --jq '[.comments[] | select(.author.login=="cloudflare-workers-and-pages") | .body][-1]' \
     | grep -o "https://[a-z0-9-]*\.[a-z0-9-]*\.pages\.dev" | head -1)
   ```

   Confira que o comentário é do último commit do PR (`Latest commit`) e que o
   status é `Deploy successful`. Com a URL:

   ```bash
   CHECK_BASE_URL="$PREVIEW" pnpm check:links
   HEADERS=$(curl -sI "$PREVIEW/")
   for expected in \
     "strict-transport-security: max-age=63072000; includeSubDomains; preload" \
     "x-frame-options: DENY" \
     "content-security-policy-report-only: default-src 'self'"; do
     grep -qiF "$expected" <<<"$HEADERS" || echo "FAIL header: $expected"
   done
   ```

   `check:links` percorre o sitemap do preview e confere home, robots,
   `llms.txt` e o post migrado. O laço exige cada header, um por um, com o
   valor de `public/_headers`; qualquer linha `FAIL header` reprova o preview.
   Sem PR, sem comentário, deploy falho ou de outro commit: registre
   "preview: não conferido" com o motivo. Não é REPROVADO por si só, mas também
   não é prova.

## Regras

1. **Nunca altere um teste para fazê-lo passar.** Teste vermelho é REPROVADO;
   conserte o código.
2. **Não declare pronto com REPROVADO.** Relate o que falhou, com o log.
3. **Sem merge.** A skill termina no veredito; o merge é do dono (ver
   "Agent-opened PRs" no `CLAUDE.md`).
4. **Nenhum comando da Vercel.** O blog saiu da Vercel (DEV-241).
5. A skill não substitui o CI; ela prova a entrega antes de pedir revisão.

## Relato

O veredito é **APROVADO** só se o passo 1 passou, o passo 2 não teve `FAIL` e,
quando o passo 3 rodou (preview do último commit com deploy bem-sucedido),
`check:links` saiu 0 e nenhum `FAIL header` apareceu. Preview falho com URL
válida é REPROVADO; preview indisponível continua "não conferido".
No relato e no PR, rotule cada afirmação:

- **provado**: observado agora, com a saída do comando ao lado
  (ex.: `pnpm smoke:out` → `OK rascunho ausente: rascunho-oculto fora de out/`);
- **testado**: coberto por teste automatizado que passou (cite o arquivo);
- **assumido**: não conferido (ex.: preview sem URL), com o motivo.
