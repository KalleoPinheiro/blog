import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkHeaders,
  expectedHeaders,
} from "../../../scripts/preview-headers";

const HEADERS_FILE = readFileSync(
  path.join(process.cwd(), "public", "_headers"),
  "utf8",
);

const SAMPLE = `# comentário
/*
  X-Frame-Options: DENY
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'

/rss.xml
  Cache-Control: public, max-age=3600
`;

const CSP = "default-src 'self'; script-src 'self'";

const statuses = (results: ReturnType<typeof checkHeaders>) =>
  results.map((result) => [result.name, result.status]);

describe("Dado o public/_headers", () => {
  it("Deve derivar só o bloco /* com nome e valor completos", () => {
    // Arrange & Act
    const expected = expectedHeaders(SAMPLE);

    // Assert
    expect(expected).toEqual([
      ["X-Frame-Options", "DENY"],
      ["Content-Security-Policy-Report-Only", CSP],
    ]);
  });

  it("Deve derivar os 7 headers do bloco /* do arquivo real", () => {
    // Arrange & Act
    const names = expectedHeaders(HEADERS_FILE).map(([name]) => name);

    // Assert
    expect(names).toEqual([
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Content-Security-Policy-Report-Only",
      "Reporting-Endpoints",
    ]);
  });

  it("Deve falhar quando o arquivo não tem bloco /*", () => {
    // Arrange & Act & Assert
    expect(() => expectedHeaders("/rss.xml\n  A: b\n")).toThrow(/\/\*/);
  });
});

describe("Dado uma resposta do preview", () => {
  const expected = expectedHeaders(SAMPLE);

  it("Deve aprovar quando cada header tem o valor completo, com o nome em qualquer caixa", () => {
    // Arrange
    const response = new Headers({
      "x-frame-options": "DENY",
      "content-security-policy-report-only": CSP,
    });

    // Act & Assert
    expect(statuses(checkHeaders(expected, response))).toEqual([
      ["X-Frame-Options", "ok"],
      ["Content-Security-Policy-Report-Only", "ok"],
    ]);
  });

  it("Deve reprovar quando a CSP vem truncada em default-src 'self'", () => {
    // Arrange
    const response = new Headers({
      "x-frame-options": "DENY",
      "content-security-policy-report-only": "default-src 'self'",
    });

    // Act & Assert
    expect(statuses(checkHeaders(expected, response))).toEqual([
      ["X-Frame-Options", "ok"],
      ["Content-Security-Policy-Report-Only", "fail"],
    ]);
  });

  it("Deve reprovar quando um dos headers está ausente", () => {
    // Arrange
    const response = new Headers({
      "content-security-policy-report-only": CSP,
    });

    // Act & Assert
    expect(statuses(checkHeaders(expected, response))).toEqual([
      ["X-Frame-Options", "fail"],
      ["Content-Security-Policy-Report-Only", "ok"],
    ]);
  });

  it("Deve reprovar quando o valor tem algo a mais além do esperado", () => {
    // Arrange
    const response = new Headers({
      "x-frame-options": "DENY",
      "content-security-policy-report-only": `${CSP}; img-src *`,
    });

    // Act & Assert
    expect(checkHeaders(expected, response)[1]?.status).toBe("fail");
  });
});
