import { describe, expect, it, vi } from "vitest";

/**
 * `generated-rss.json` is a build product, not in git, and CI runs unit tests
 * before `pnpm build`. The mock stands in for it with the published posts
 * only, which is what `scripts/write-rss-html.ts` writes.
 */
vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  const dir = `${process.cwd()}/content/posts`;
  const published = actual
    .readdirSync(dir)
    .filter((file) =>
      /^status: published$/m.test(
        actual.readFileSync(`${dir}/${file}`, "utf8"),
      ),
    )
    .map((file) =>
      file.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.mdx$/, ""),
    );
  const generated = JSON.stringify(
    published.map((slug) => ({ slug, html: `<p>${slug}</p>` })),
  );
  const readFileSync = ((file: string, options?: unknown) =>
    String(file).endsWith("generated-rss.json")
      ? generated
      : actual.readFileSync(
          file,
          options as BufferEncoding,
        )) as typeof actual.readFileSync;
  return { ...actual, default: { ...actual, readFileSync }, readFileSync };
});

const { GET } = await import("@/app/rss.xml/route");

describe("Dado a rota /rss.xml fora de produção", () => {
  it("Deve servir o feed sem rascunho quando o processo roda em desenvolvimento ou teste", async () => {
    // Arrange
    expect(process.env.NODE_ENV).not.toBe("production");

    // Act
    const response = GET();
    const xml = await response.text();

    // Assert
    expect(response.headers.get("Content-Type")).toBe(
      "application/rss+xml; charset=utf-8",
    );
    expect(xml).toContain("/posts/rsc-mental-model");
    expect(xml).not.toContain("rascunho-oculto");
  });
});
