/**
 * Checks that a deployed URL (a Cloudflare Pages preview) sends every header
 * of the `/*` block of `public/_headers`, by exact name and full value. The
 * expected headers come from that file, never from a copy.
 *
 *   pnpm check:headers https://<hash>.blog-80r.pages.dev
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export type HeaderPair = readonly [name: string, value: string];

export interface HeaderResult {
  readonly name: string;
  readonly status: "ok" | "fail";
  readonly detail: string;
}

/** The `/*` block of a `_headers` file: a path line, then indented `Name: value`. */
export function expectedHeaders(text: string): HeaderPair[] {
  const pairs: HeaderPair[] = [];
  let inBlock = false;
  let found = false;

  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      inBlock = trimmed === "/*";
      found ||= inBlock;
      continue;
    }
    if (!inBlock) continue;
    const separator = trimmed.indexOf(":");
    pairs.push([
      trimmed.slice(0, separator).trim(),
      trimmed.slice(separator + 1).trim(),
    ]);
  }

  if (!found) throw new Error("public/_headers has no /* block");
  return pairs;
}

/** HTTP header names are case-insensitive; values must match in full. */
export function checkHeaders(
  expected: readonly HeaderPair[],
  actual: Headers,
): HeaderResult[] {
  return expected.map(([name, value]) => {
    const received = actual.get(name);
    if (received === null) {
      return { name, status: "fail", detail: "ausente" };
    }
    if (received.trim() !== value) {
      return {
        name,
        status: "fail",
        detail: `esperado "${value}", recebido "${received}"`,
      };
    }
    return { name, status: "ok", detail: value };
  });
}

async function main(): Promise<void> {
  const url = process.argv[2];
  if (!url) {
    console.error("uso: pnpm check:headers <url>");
    process.exit(2);
  }
  const expected = expectedHeaders(
    readFileSync(path.join(process.cwd(), "public", "_headers"), "utf8"),
  );
  const response = await fetch(url, { redirect: "manual" });
  const results = checkHeaders(expected, response.headers);
  for (const { name, status, detail } of results) {
    console.log(`${status.toUpperCase().padEnd(4)}  ${name}: ${detail}`);
  }
  if (results.some((result) => result.status === "fail")) process.exit(1);
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) void main();
