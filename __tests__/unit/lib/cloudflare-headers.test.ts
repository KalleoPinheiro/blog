import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { securityHeaders } from "@/lib/security-headers";

/** Cloudflare Pages reads `out/_headers`, which `next build` copies from `public/`. */
const HEADERS_FILE = path.join(process.cwd(), "public", "_headers");

type Rules = ReadonlyMap<string, ReadonlyMap<string, string>>;

/** Minimal `_headers` parser: a path line, then indented `Name: value` lines. */
function parseHeaders(text: string): Rules {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;

  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
      continue;
    }
    const separator = line.indexOf(":");
    current?.set(
      line.slice(0, separator).trim(),
      line.slice(separator + 1).trim(),
    );
  }
  return rules;
}

const rules = parseHeaders(readFileSync(HEADERS_FILE, "utf8"));
const header = (rule: string, name: string) => rules.get(rule)?.get(name);

describe("Dado o public/_headers do Cloudflare Pages", () => {
  it("Deve aplicar cada security header a todas as rotas, com o mesmo valor", () => {
    // Arrange
    const expected = securityHeaders.map(({ key, value }) => [key, value]);

    // Act
    const global = [...(rules.get("/*") ?? new Map()).entries()];

    // Assert
    expect(global).toEqual(expected);
  });

  it("Deve manter o Content-Type e o Cache-Control do RSS", () => {
    expect(header("/rss.xml", "Content-Type")).toBe(
      "application/rss+xml; charset=utf-8",
    );
    expect(header("/rss.xml", "Cache-Control")).toBe(
      "public, max-age=3600, s-maxage=86400",
    );
  });

  it("Deve manter o Link describedby do llms.txt", () => {
    expect(header("/llms.txt", "Link")).toBe('</llms.txt>; rel="describedby"');
  });

  it("Deve servir as imagens OG sem extensão como PNG", () => {
    expect(header("/opengraph-image", "Content-Type")).toBe("image/png");
    expect(header("/posts/*/opengraph-image/post", "Content-Type")).toBe(
      "image/png",
    );
  });

  it("Deve ficar dentro dos limites do Cloudflare (100 regras, 2.000 caracteres por linha)", () => {
    const text = readFileSync(HEADERS_FILE, "utf8");

    expect(rules.size).toBeLessThanOrEqual(100);
    for (const line of text.split("\n")) {
      expect(line.length).toBeLessThanOrEqual(2000);
    }
  });
});
