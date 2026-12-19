/**
 * Smoke check of the static export in `out/`, after `pnpm build`. It reads
 * files only; no server. Drafts come from the frontmatter, never a fixed slug.
 *
 *   pnpm smoke:out
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadPostsFrom, postsDirectory } from "../src/lib/content/load";
import { site } from "../src/lib/site";

export interface SmokePost {
  readonly slug: string;
  readonly status: "draft" | "published";
}

export interface SmokeOptions {
  readonly outDir: string;
  readonly headersFile: string;
  readonly origin: string;
  readonly posts: readonly SmokePost[];
}

export interface SmokeResult {
  readonly name: string;
  readonly status: "ok" | "fail" | "skip";
  readonly detail: string;
}

/** Files that list posts: a draft slug must not appear in any of them. */
const LISTINGS = [
  "index.html",
  "rss.xml",
  "sitemap.xml",
  "llms.txt",
  "search-index.json",
] as const;

type Check = (options: SmokeOptions) => SmokeResult;

const ok = (name: string, detail: string): SmokeResult => ({
  name,
  status: "ok",
  detail,
});
const fail = (name: string, detail: string): SmokeResult => ({
  name,
  status: "fail",
  detail,
});

function read(outDir: string, relative: string): string | undefined {
  const file = path.join(outDir, relative);
  return existsSync(file) ? readFileSync(file, "utf8") : undefined;
}

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Slugs are lowercase kebab-case, so a following `[a-z0-9-]` means a longer
 * slug: `/posts/tech` must not match inside `/posts/tech-news`.
 */
function linksPost(text: string, slug: string, prefix = ""): boolean {
  const pattern = `${escapeRegExp(prefix)}/posts/${escapeRegExp(slug)}(?![a-z0-9-])`;
  return new RegExp(pattern).test(text);
}

/** A post URL in HTML, XML or text, or the `slug` field of the search index. */
function mentionsPost(text: string, slug: string): boolean {
  return linksPost(text, slug) || text.includes(`"slug":"${slug}"`);
}

function hasOrigin(loc: string, origin: string): boolean {
  try {
    return new URL(loc).origin === new URL(origin).origin;
  } catch {
    return false;
  }
}

const published = (posts: readonly SmokePost[]) =>
  posts.filter((post) => post.status === "published");

const checkHome: Check = ({ outDir, posts }) => {
  const html = read(outDir, "index.html");
  if (html === undefined) return fail("home", "out/index.html não existe");
  const missing = published(posts).filter(
    (post) => !linksPost(html, post.slug),
  );
  if (missing.length > 0) {
    return fail(
      "home",
      `sem link para ${missing.map((p) => p.slug).join(", ")}`,
    );
  }
  return ok("home", `linka ${published(posts).length} post(s) publicado(s)`);
};

const checkPublished: Check = ({ outDir, posts }) => {
  const list = published(posts);
  if (list.length === 0) return fail("post publicado", "nenhum post publicado");
  const missing = list.filter(
    (post) => read(outDir, `posts/${post.slug}.html`) === undefined,
  );
  if (missing.length > 0) {
    return fail(
      "post publicado",
      `sem HTML: ${missing.map((p) => `posts/${p.slug}.html`).join(", ")}`,
    );
  }
  return ok("post publicado", `${list.length} página(s) em out/posts/`);
};

const checkDrafts: Check = ({ outDir, posts }) => {
  const drafts = posts.filter((post) => post.status === "draft");
  if (drafts.length === 0) {
    return {
      name: "rascunho ausente",
      status: "skip",
      detail: "nenhum post com status: draft no repositório",
    };
  }
  const leaks: string[] = [];
  for (const { slug } of drafts) {
    if (existsSync(path.join(outDir, "posts", `${slug}.html`))) {
      leaks.push(`posts/${slug}.html`);
    }
    if (existsSync(path.join(outDir, "posts", slug))) {
      leaks.push(`posts/${slug}/`);
    }
    for (const file of LISTINGS) {
      const text = read(outDir, file);
      if (text === undefined) leaks.push(`${file} ausente`);
      else if (mentionsPost(text, slug)) leaks.push(`${slug} em ${file}`);
    }
  }
  if (leaks.length > 0) return fail("rascunho ausente", leaks.join("; "));
  return ok(
    "rascunho ausente",
    `${drafts.map((p) => p.slug).join(", ")} fora de out/`,
  );
};

const checkRss: Check = ({ outDir, origin, posts }) => {
  const xml = read(outDir, "rss.xml");
  if (xml === undefined) return fail("rss", "out/rss.xml não existe");
  if (!xml.startsWith("<?xml") || !xml.includes("<rss")) {
    return fail("rss", "out/rss.xml não é um feed RSS");
  }
  const missing = published(posts).filter(
    (post) => !linksPost(xml, post.slug, origin),
  );
  if (missing.length > 0) {
    return fail(
      "rss",
      `sem item para ${missing.map((p) => p.slug).join(", ")}`,
    );
  }
  return ok("rss", `feed com ${published(posts).length} item(ns) publicados`);
};

const checkSitemap: Check = ({ outDir, origin, posts }) => {
  const xml = read(outDir, "sitemap.xml");
  if (xml === undefined) return fail("sitemap", "out/sitemap.xml não existe");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? "");
  const foreign = locs.filter((loc) => !hasOrigin(loc, origin));
  if (foreign.length > 0) {
    return fail("sitemap", `URL fora de ${origin}: ${foreign.join(", ")}`);
  }
  const missing = published(posts).filter(
    (post) => !locs.includes(`${origin}/posts/${post.slug}`),
  );
  if (missing.length > 0) {
    return fail("sitemap", `sem ${missing.map((p) => p.slug).join(", ")}`);
  }
  return ok("sitemap", `${locs.length} URL(s) absolutas em ${origin}`);
};

const checkRobots: Check = ({ outDir, origin }) => {
  const text = read(outDir, "robots.txt");
  if (text === undefined) return fail("robots", "out/robots.txt não existe");
  const line = `Sitemap: ${origin}/sitemap.xml`;
  if (!text.includes(line)) return fail("robots", `falta "${line}"`);
  return ok("robots", line);
};

const checkHeaders: Check = ({ outDir, headersFile }) => {
  const copy = read(outDir, "_headers");
  if (copy === undefined) return fail("_headers", "out/_headers não existe");
  if (copy !== readFileSync(headersFile, "utf8")) {
    return fail("_headers", "out/_headers difere de public/_headers");
  }
  return ok("_headers", "out/_headers idêntico a public/_headers");
};

const CHECKS: readonly Check[] = [
  checkHome,
  checkPublished,
  checkDrafts,
  checkRss,
  checkSitemap,
  checkRobots,
  checkHeaders,
];

export function smokeCheckOut(options: SmokeOptions): SmokeResult[] {
  return CHECKS.map((check) => check(options));
}

function main(): void {
  const results = smokeCheckOut({
    outDir: path.join(process.cwd(), "out"),
    headersFile: path.join(process.cwd(), "public", "_headers"),
    origin: site.url,
    posts: loadPostsFrom(postsDirectory()),
  });
  for (const { name, status, detail } of results) {
    console.log(`${status.toUpperCase().padEnd(4)}  ${name}: ${detail}`);
  }
  if (results.some((result) => result.status === "fail")) process.exit(1);
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) main();
