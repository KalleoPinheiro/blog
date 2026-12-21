import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeaturedCard } from "@/components/FeaturedCard";
import { makePost } from "./fixtures";

describe("Dado o FeaturedCard", () => {
  it("Deve linkar para o post pelo slug", () => {
    // Arrange & Act
    render(<FeaturedCard post={makePost({ slug: "cache-invalidation" })} />);

    // Assert
    expect(
      screen.getByRole("link", { name: /modelo mental/i }),
    ).toHaveAttribute("href", "/posts/cache-invalidation");
  });

  it("Deve usar as classes do design system", () => {
    // Arrange & Act
    const { container } = render(<FeaturedCard post={makePost()} />);

    // Assert
    expect(container.querySelector(".sv-featured-card")).not.toBeNull();
    expect(container.querySelector(".sv-featured-card__title")).not.toBeNull();
  });

  it("Deve renderizar a arte decorativa no slot visual", () => {
    // Arrange & Act
    const { container } = render(<FeaturedCard post={makePost()} />);

    // Assert
    const visual = container.querySelector(".sv-featured-card__visual");
    expect(visual).not.toBeNull();
    expect(visual?.querySelector("svg")).not.toBeNull();
  });

  it("Deve exibir o selo de destaque", () => {
    // Arrange & Act
    render(<FeaturedCard post={makePost()} />);

    // Assert
    expect(screen.getByText(/Em destaque/)).toBeInTheDocument();
  });

  it("Deve mostrar título, resumo, data e tempo de leitura quando renderizado", () => {
    // Arrange
    const post = makePost({
      title: "Título em destaque",
      excerpt: "Resumo em destaque",
      date: "21 Dez 2026",
      readMin: 6,
    });

    // Act
    render(<FeaturedCard post={post} />);

    // Assert
    expect(
      screen.getByRole("heading", { name: "Título em destaque" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Resumo em destaque")).toBeInTheDocument();
    expect(screen.getByText("21 Dez 2026")).toBeInTheDocument();
    expect(screen.getByText("6 min")).toBeInTheDocument();
  });

  it("Deve usar a capa no slot visual, no lugar da arte, quando o post tem capa", () => {
    // Arrange
    const post = makePost({
      cover: "/covers/agente-ui-ou-api.webp",
      coverAlt: "Descrição da capa.",
    });

    // Act
    const { container } = render(<FeaturedCard post={post} />);

    // Assert
    const visual = container.querySelector(".sv-featured-card__visual");
    const img = screen.getByRole("img", { name: "Descrição da capa." });
    expect(visual?.contains(img)).toBe(true);
    expect(visual?.querySelector("svg")).toBeNull();
    expect(img).toHaveAttribute("width", "1600");
    expect(img).toHaveAttribute("height", "900");
    expect(img).toHaveClass("aspect-video", "object-cover");
    // O slot da lib tem min-height de 160px: com capa ele deve seguir só o 16:9.
    expect((visual as HTMLElement).style.minHeight).toBe("0px");
  });

  it("Deve carregar a capa do destaque sem lazy, porque ela está acima da dobra", () => {
    // Arrange & Act
    render(<FeaturedCard post={makePost({ cover: "/covers/x.webp" })} />);

    // Assert
    expect(screen.getByRole("img")).not.toHaveAttribute("loading", "lazy");
  });
});
