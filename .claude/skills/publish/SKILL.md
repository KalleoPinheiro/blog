---

name: publish
description: Fluxo completo para escrever e publicar um post do blog, do rascunho `status: draft` até conferir o post no domínio depois do merge do dono. Use ao escrever, revisar, ilustrar ou publicar um post, ao preparar o PR de um post, ou quando pedirem "publica o post", "abre o rascunho", "gera a capa". Não use para mudanças de código ou de layout, nem para mergear.
---

# publish

O fluxo de um post, na ordem em que ele acontece. Cada passo depende do
anterior; não pule nem inverta. O formato do frontmatter e dos componentes MDX
está no `README.md` ("Escrever e publicar um post") e no schema
`src/lib/content/schema.ts`; esta skill não repete esse formato, só o processo.

Regras que valem do início ao fim:

- **Merge é do dono.** Apagar branch remota também. Nada de force-push
  (`--force-with-lease` na própria branch, depois de rebase, é permitido).
- **Nada sai sem aprovação explícita do dono**: nem `status: published`, nem
  capa, nem texto de LinkedIn. Silêncio não é aprovação.
- **Texto público não nomeia sistemas do dono** nem detalha comportamento
  operacional ou de autenticação deles. O argumento se prova com um exemplo
  genérico. O repositório é público.

## 1. Rascunho

1. Crie `content/posts/YYYY-MM-DD-slug.mdx` com `status: draft`. A data e o
   slug do nome do arquivo batem com `date` e `slug` do frontmatter
   (`pnpm content:validate` reprova se não baterem).
2. Branch e PR seguem o `CLAUDE.md` (Git Workflow) e citam a issue `DEV-N`.

## 2. Revisão factual

- Confira cada afirmação técnica na fonte primária (documentação oficial,
  changelog, artigo original) e registre as usadas em `sources`.
- Não afirme mais do que a fonte sustenta. Onde a documentação é omissa,
  diga que é omissa, ou corte a frase.

## 3. Humanizer

- Rode a skill humanizer no texto **antes** de mostrá-lo ao dono, em toda
  versão apresentada, não só na primeira.
- A abertura não pressupõe contexto do leitor: quem chega pelo RSS ou por um
  link solto entende do que se trata sem ter lido posts anteriores nem
  conhecer o dono.

## 4. Capa

1. Conceito: ilustração escura (dark), **sem texto** na imagem.
2. Gere variantes e mostre ao dono. Só segue a variante que ele aprovar.
3. Exporte em WebP 1600x900 (16:9) para `public/covers/<slug>.webp`.
4. No frontmatter: `cover: /covers/<slug>.webp` e `coverAlt` descrevendo a
   imagem para leitores de tela (`coverAlt` sem `cover` é erro de validação).

## 5. Aprovação e data final

- O post só vira `status: published` com aprovação explícita do dono.
- A data final é a do dia da publicação: no dia, atualize `date` e renomeie
  o arquivo para `YYYY-MM-DD` dessa data.
- Testes que leem o disco fixam os posts publicados: atualize a lista de
  slugs publicados e a data mais recente em
  `__tests__/unit/lib/content/schema-and-load.test.ts`, e o post em destaque em
  `e2e/blog.spec.ts`, quando o novo post mudar o destaque.

## 6. Verificação

1. Suíte completa: `pnpm test:ci`, depois a skill `verify`
   (`.claude/skills/verify/SKILL.md`), que inclui `pnpm smoke:out` e, com
   preview, `pnpm check:links` e `pnpm check:headers`.
2. Enquanto é rascunho: nenhum build de produção, preview do Pages incluído,
   renderiza o post. Ele responde 404 e fica fora da home, do RSS, do sitemap,
   do `llms.txt` e da busca. Nunca diga que o rascunho pode ser lido no
   preview; para ler, é `pnpm dev`.
3. Depois de publicado: o post responde 200 e aparece na home, no RSS, no
   sitemap, no `llms.txt` e na busca.

## 7. Pull request

- Corpo com `Refs DEV-N`. **Sem palavra de fechamento** (`Fixes`, `Closes`,
  `Resolves`) antes da hora: a issue fecha só depois da conferência do
  passo 8.
- Corpo em **provado / testado / assumido**, como define a skill `verify`.
- Se a rede da sessão bloquear `*.pages.dev`, o preview entra como
  **assumido**, apoiado no `pnpm smoke:out` do export, com o motivo escrito.
- Acompanhe os checks até ficarem verdes (seção "Agent-opened PRs" do
  `CLAUDE.md`).

## 8. Depois do merge

O merge é do dono. Depois dele, abra
`https://blog.kalleopinheiro.com.br/posts/<slug>` e confira o post e a capa
no domínio. Só então feche a issue.

## 9. LinkedIn (quando houver)

- O texto vai em `content/social/<slug>/linkedin.md` (convenção em
  `content/social/README.md`; não é renderizado no site).
- Mostre o texto **na íntegra** ao dono e espere a aprovação antes de
  publicar. Ele passa pelo humanizer como o post.
