import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostCard } from "@/components/PostCard";
import { makePost } from "./fixtures";

describe("Dado o PostCard", () => {
  it("Deve linkar para o post pelo slug quando o post é renderizado", () => {
    // Arrange & Act
    render(<PostCard post={makePost({ slug: "narrowing" })} />);

    // Assert — o href é o que garante que o next/link não se perdeu na
    // migração para as recipes da lib.
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/posts/narrowing",
    );
  });

  it("Deve exibir título, resumo e metadados quando o post tem esses campos", () => {
    // Arrange
    const post = makePost({ title: "Título", excerpt: "Resumo", readMin: 7 });

    // Act
    render(<PostCard post={post} />);

    // Assert
    expect(screen.getByRole("link", { name: "Título" })).toBeInTheDocument();
    expect(screen.getByText("Resumo")).toBeInTheDocument();
    expect(screen.getByText(post.date)).toBeInTheDocument();
    expect(screen.getByText(/7 min/)).toBeInTheDocument();
  });

  it("Deve usar as classes do design system quando renderizado", () => {
    // Arrange & Act
    const { container } = render(<PostCard post={makePost()} />);

    // Assert
    expect(container.querySelector(".sv-post-card")).not.toBeNull();
    expect(container.querySelector(".sv-post-card__title")).not.toBeNull();
  });

  it("Deve exibir a categoria do post quando a categoria existe no mapa", () => {
    // Arrange & Act
    render(<PostCard post={makePost({ category: "arch" })} />);

    // Assert
    expect(screen.getByText("Arquitetura")).toBeInTheDocument();
  });

  it("Deve mostrar a capa 16:9 com alt e tamanho declarados quando o post tem capa", () => {
    // Arrange
    const post = makePost({
      cover: "/covers/agente-ui-ou-api.webp",
      coverAlt: "Tela de checkout e um fluxo de API.",
    });

    // Act
    render(<PostCard post={post} />);

    // Assert — width/height reservam o espaço (zero CLS); o aspect-ratio e o
    // object-cover impedem distorção quando a imagem não é 16:9.
    const img = screen.getByRole("img", {
      name: "Tela de checkout e um fluxo de API.",
    });
    expect(img).toHaveAttribute("src", "/covers/agente-ui-ou-api.webp");
    expect(img).toHaveAttribute("width", "1600");
    expect(img).toHaveAttribute("height", "900");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveClass("aspect-video", "object-cover", "w-full");
  });

  it("Deve cair para o título no alt quando a capa não tem coverAlt", () => {
    // Arrange & Act
    render(
      <PostCard
        post={makePost({ title: "Título", cover: "/covers/x.webp" })}
      />,
    );

    // Assert
    expect(screen.getByRole("img")).toHaveAttribute("alt", "Título");
  });

  it("Deve renderizar sem imagem nem espaço reservado quando o post não tem capa", () => {
    // Arrange & Act
    const { container } = render(<PostCard post={makePost()} />);

    // Assert
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[data-card-cover]")).toBeNull();
  });
});
