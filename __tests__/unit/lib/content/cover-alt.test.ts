import { describe, expect, it } from "vitest";
import { postFrontmatterSchema } from "@/lib/content/schema";

const BASE = {
  title: "Um titulo",
  slug: "um-titulo",
  date: "2026-05-12",
  status: "draft",
  category: "dev",
  tags: ["React"],
  excerpt: "Um resumo curto.",
} as const;

describe("Dado o texto alternativo da capa no frontmatter", () => {
  it("Deve aceitar cover com coverAlt quando os dois estão preenchidos", () => {
    // Arrange
    const input = {
      ...BASE,
      cover: "/covers/um-titulo.webp",
      coverAlt: "Descrição da capa.",
    };

    // Act
    const parsed = postFrontmatterSchema.safeParse(input);

    // Assert
    expect(parsed.success).toBe(true);
    expect(parsed.data?.coverAlt).toBe("Descrição da capa.");
  });

  it("Deve aceitar cover sem coverAlt quando o post é antigo ou a capa é externa", () => {
    // Arrange
    const input = { ...BASE, cover: "https://example.com/capa.png" };

    // Act
    const parsed = postFrontmatterSchema.safeParse(input);

    // Assert
    expect(parsed.success).toBe(true);
    expect(parsed.data?.coverAlt).toBeUndefined();
  });

  it("Deve rejeitar coverAlt quando não há cover", () => {
    // Arrange
    const input = { ...BASE, coverAlt: "Descrição sem capa." };

    // Act
    const parsed = postFrontmatterSchema.safeParse(input);

    // Assert
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.map((issue) => issue.path.join("."))).toContain(
      "coverAlt",
    );
  });

  it("Deve rejeitar coverAlt vazio quando só tem espaços", () => {
    // Arrange
    const input = { ...BASE, cover: "/covers/um-titulo.webp", coverAlt: "   " };

    // Act
    const parsed = postFrontmatterSchema.safeParse(input);

    // Assert
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.map((issue) => issue.path.join("."))).toContain(
      "coverAlt",
    );
  });
});
