import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type SmokePost, smokeCheckOut } from "../../../scripts/smoke-out";

const ORIGIN = "https://blog.example.com";
const HEADERS = "/*\n  X-Frame-Options: DENY\n";

const PUBLISHED: SmokePost = { slug: "publicado", status: "published" };
const DRAFT: SmokePost = { slug: "rascunho", status: "draft" };

let root: string;
let outDir: string;
let headersFile: string;

function write(relative: string, content: string): void {
  const file = path.join(outDir, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

/** A minimal export that passes every check for PUBLISHED and DRAFT. */
function writeHealthyExport(): void {
  write("index.html", '<a href="/posts/publicado">Publicado</a>');
  write("posts/publicado.html", "<h1>Publicado</h1>");
  write(
    "rss.xml",
    `<?xml version="1.0"?><rss><channel><item><link>${ORIGIN}/posts/publicado</link></item></channel></rss>`,
  );
  write(
    "sitemap.xml",
    `<urlset><url><loc>${ORIGIN}</loc></url><url><loc>${ORIGIN}/posts/publicado</loc></url></urlset>`,
  );
  write("robots.txt", `User-Agent: *\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  write("llms.txt", "# blog\n- /posts/publicado\n");
  write("search-index.json", '[{"slug":"publicado"}]');
  write("_headers", HEADERS);
}

function run(posts: readonly SmokePost[] = [PUBLISHED, DRAFT]) {
  return smokeCheckOut({ outDir, headersFile, origin: ORIGIN, posts });
}

function statusOf(results: ReturnType<typeof run>, name: string) {
  return results.find((result) => result.name === name)?.status;
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "smoke-out-"));
  outDir = path.join(root, "out");
  headersFile = path.join(root, "_headers");
  writeFileSync(headersFile, HEADERS);
  writeHealthyExport();
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("Dado um export estático saudável", () => {
  it("Deve aprovar home, post, rascunho, RSS, sitemap, robots e _headers quando tudo bate", () => {
    // Arrange: writeHealthyExport()

    // Act
    const results = run();

    // Assert
    expect(results.map((result) => [result.name, result.status])).toEqual([
      ["home", "ok"],
      ["post publicado", "ok"],
      ["rascunho ausente", "ok"],
      ["rss", "ok"],
      ["sitemap", "ok"],
      ["robots", "ok"],
      ["_headers", "ok"],
    ]);
  });
});

describe("Dado um export com defeito", () => {
  it("Deve reprovar a home quando ela não linka o post publicado", () => {
    // Arrange
    write("index.html", "<main></main>");

    // Act & Assert
    expect(statusOf(run(), "home")).toBe("fail");
  });

  it("Deve reprovar o post quando o HTML do publicado não foi gerado", () => {
    // Arrange
    rmSync(path.join(outDir, "posts", "publicado.html"));

    // Act & Assert
    expect(statusOf(run(), "post publicado")).toBe("fail");
  });

  it("Deve reprovar quando o rascunho tem página gerada", () => {
    // Arrange
    write("posts/rascunho.html", "<h1>Rascunho</h1>");

    // Act & Assert
    expect(statusOf(run(), "rascunho ausente")).toBe("fail");
  });

  it.each([
    "index.html",
    "rss.xml",
    "sitemap.xml",
    "llms.txt",
    "search-index.json",
  ])("Deve reprovar quando o rascunho é citado em %s", (file) => {
    // Arrange
    write(file, `/posts/publicado /posts/rascunho ${ORIGIN}/sitemap.xml`);

    // Act & Assert
    expect(statusOf(run(), "rascunho ausente")).toBe("fail");
  });

  it("Deve reprovar o RSS quando o arquivo não é um feed", () => {
    // Arrange
    write("rss.xml", "<html></html>");

    // Act & Assert
    expect(statusOf(run(), "rss")).toBe("fail");
  });

  it("Deve reprovar o sitemap quando uma URL não é absoluta no domínio público", () => {
    // Arrange
    write(
      "sitemap.xml",
      `<urlset><url><loc>${ORIGIN}/posts/publicado</loc></url><url><loc>/sobre</loc></url></urlset>`,
    );

    // Act & Assert
    expect(statusOf(run(), "sitemap")).toBe("fail");
  });

  it("Deve reprovar o robots quando falta o Sitemap de produção", () => {
    // Arrange
    write("robots.txt", "User-Agent: *\n");

    // Act & Assert
    expect(statusOf(run(), "robots")).toBe("fail");
  });

  it("Deve reprovar o _headers quando a cópia em out/ difere de public/", () => {
    // Arrange
    write("_headers", "/*\n  X-Frame-Options: SAMEORIGIN\n");

    // Act & Assert
    expect(statusOf(run(), "_headers")).toBe("fail");
  });

  it("Deve reprovar tudo que lê arquivo quando out/ não existe", () => {
    // Arrange
    rmSync(outDir, { recursive: true, force: true });

    // Act
    const results = run();

    // Assert
    expect(results.every((result) => result.status === "fail")).toBe(true);
  });
});

describe("Dado slugs que são prefixo um do outro", () => {
  const SHORT: SmokePost = { slug: "tech", status: "published" };
  const LONG: SmokePost = { slug: "tech-news", status: "published" };

  it("Deve reprovar a home quando só o slug mais longo está linkado", () => {
    // Arrange
    write("index.html", '<a href="/posts/tech-news">Tech news</a>');

    // Act & Assert
    expect(statusOf(run([SHORT, LONG]), "home")).toBe("fail");
  });

  it("Deve reprovar o RSS quando só o item do slug mais longo existe", () => {
    // Arrange
    write(
      "rss.xml",
      `<?xml version="1.0"?><rss><channel><item><link>${ORIGIN}/posts/tech-news</link></item></channel></rss>`,
    );

    // Act & Assert
    expect(statusOf(run([SHORT, LONG]), "rss")).toBe("fail");
  });

  it("Deve aprovar o rascunho ausente quando só um publicado tem o slug do draft como prefixo", () => {
    // Arrange
    const draft: SmokePost = { slug: "tech", status: "draft" };
    write("index.html", '<a href="/posts/tech-news">Tech news</a>');
    write("posts/tech-news.html", "<h1>Tech news</h1>");
    write(
      "rss.xml",
      `<?xml version="1.0"?><rss><link>${ORIGIN}/posts/tech-news</link></rss>`,
    );
    write(
      "sitemap.xml",
      `<urlset><url><loc>${ORIGIN}/posts/tech-news</loc></url></urlset>`,
    );
    write("llms.txt", "- [Tech news](/posts/tech-news): resumo\n");
    write(
      "search-index.json",
      '[{"slug":"tech-news","href":"/posts/tech-news"}]',
    );

    // Act & Assert
    expect(statusOf(run([LONG, draft]), "rascunho ausente")).toBe("ok");
  });

  it("Deve reprovar o rascunho quando o índice de busca traz o slug exato do draft", () => {
    // Arrange
    write("search-index.json", '[{"slug":"publicado"},{"slug":"rascunho"}]');

    // Act & Assert
    expect(statusOf(run(), "rascunho ausente")).toBe("fail");
  });
});

describe("Dado um sitemap com host parecido com o público", () => {
  it("Deve reprovar quando a URL só começa com a origem mas é outro host", () => {
    // Arrange
    write(
      "sitemap.xml",
      `<urlset><url><loc>${ORIGIN}/posts/publicado</loc></url><url><loc>${ORIGIN}.example.net/sobre</loc></url></urlset>`,
    );

    // Act & Assert
    expect(statusOf(run(), "sitemap")).toBe("fail");
  });
});

describe("Dado um repositório sem rascunho", () => {
  it("Deve pular a checagem do rascunho em vez de aprová-la quando não há draft", () => {
    // Arrange
    const posts = [PUBLISHED];

    // Act & Assert
    expect(statusOf(run(posts), "rascunho ausente")).toBe("skip");
  });
});
