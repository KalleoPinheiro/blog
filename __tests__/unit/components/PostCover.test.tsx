import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostCover } from "@/components/PostCover";

describe("Dado a capa do post", () => {
  it("Deve usar o coverAlt no alt quando ele está presente", () => {
    // Arrange & Act
    render(
      <PostCover
        src="/covers/um-titulo.webp"
        alt="Descrição da capa."
        title="Um titulo"
      />,
    );

    // Assert
    expect(screen.getByRole("img")).toHaveAttribute(
      "alt",
      "Descrição da capa.",
    );
  });

  it("Deve cair para o título no alt quando não há coverAlt", () => {
    // Arrange & Act
    render(<PostCover src="/covers/um-titulo.webp" title="Um titulo" />);

    // Assert
    expect(screen.getByRole("img")).toHaveAttribute("alt", "Um titulo");
  });

  it("Deve reservar 1600x900 e manter o CSS responsivo quando renderiza", () => {
    // Arrange & Act
    render(<PostCover src="/covers/um-titulo.webp" title="Um titulo" />);

    // Assert
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("src", "/covers/um-titulo.webp");
    expect(img).toHaveAttribute("width", "1600");
    expect(img).toHaveAttribute("height", "900");
    expect(img).toHaveClass("mt-10", "w-full", "rounded-lg");
  });
});
