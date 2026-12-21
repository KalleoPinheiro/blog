import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/Header";
import { ThemeProvider } from "@/components/ThemeProvider";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

import { usePathname } from "next/navigation";

const mockUsePathname = vi.mocked(usePathname);

/**
 * O jsdom não carrega o CSS da lib, que mostra o `<nav>` sempre no desktop;
 * fechado, o menu mobile fica com `display: none` inline. Por isso os links
 * são consultados com `hidden: true`. A visibilidade real é coberta no e2e.
 *
 * O `ThemeToggle` da lib lê o contexto do `ThemeProvider` e lança sem ele.
 * Na aplicação o Header sempre roda dentro do provider (`app/layout.tsx`), então
 * o teste reproduz esse aninhamento em vez de mockar o contexto.
 */
function renderWithTheme(ui: ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  mockUsePathname.mockReturnValue("/");
});

describe("Dado o Header", () => {
  it("Deve renderizar a navegação principal", () => {
    // Arrange & Act
    renderWithTheme(<Header />);

    // Assert
    expect(
      screen.getByRole("link", { name: "Posts", hidden: true }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "Tags", hidden: true }),
    ).toHaveAttribute("href", "/tags");
    expect(
      screen.getByRole("link", { name: "Sobre", hidden: true }),
    ).toHaveAttribute("href", "/sobre");
    expect(
      screen.getByRole("link", { name: "RSS", hidden: true }),
    ).toHaveAttribute("href", "/rss.xml");
  });

  it("Deve aplicar o vidro quando a página já está rolada", () => {
    Object.defineProperty(window, "scrollY", {
      value: 20,
      configurable: true,
    });
    const { container } = renderWithTheme(<Header />);
    expect(container.querySelector("header")?.className).toContain("sv-glass");
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });

  it("Deve ter fundo próprio antes mesmo de rolar, para o texto não passar por baixo", () => {
    // Arrange & Act
    const { container } = renderWithTheme(<Header />);

    // Assert — o fundo vem do servidor (style), não depende do JS de scroll.
    const header = container.querySelector("header") as HTMLElement;
    expect(header.style.backgroundColor).toBe("var(--sv-bg)");
  });

  it("Deve usar as classes do design system", () => {
    // Arrange & Act
    const { container } = renderWithTheme(<Header />);

    // Assert
    expect(container.querySelector(".sv-header")).not.toBeNull();
    expect(container.querySelector(".sv-header__nav")).not.toBeNull();
  });

  it("Deve exibir o ThemeToggle no slot de ações quando renderizado", () => {
    // Arrange & Act
    const { container } = renderWithTheme(<Header />);

    // Assert — o toggle vem da lib; consultar pelo nome acessível evita dar
    // falso positivo com o botão de busca, que também mora nesse slot.
    const actions = container.querySelector(".sv-header__actions");
    expect(actions).not.toBeNull();
    expect(
      within(actions as HTMLElement).getByRole("button", {
        name: /alternar tema/i,
      }),
    ).toBeInTheDocument();
  });

  it("Deve abrir a busca, que a lib não cobre", async () => {
    // Arrange
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [],
      }),
    );
    renderWithTheme(<Header />);
    const search = screen.getByRole("button", { name: /buscar posts/i });
    expect(search).not.toHaveAttribute("aria-disabled");

    // Act
    await userEvent.click(search);

    // Assert
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("Deve marcar 'Posts' como ativo quando a rota é a home", () => {
    // Arrange
    mockUsePathname.mockReturnValue("/");

    // Act
    renderWithTheme(<Header />);

    // Assert
    expect(
      screen.getByRole("link", { name: "Posts", hidden: true }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("Deve marcar 'Posts' como ativo quando a rota é a página de um post", () => {
    // Arrange
    mockUsePathname.mockReturnValue("/posts/rsc-mental-model");

    // Act
    renderWithTheme(<Header />);

    // Assert — /posts/[slug] é filha da listagem, então "Posts" continua ativo.
    expect(
      screen.getByRole("link", { name: "Posts", hidden: true }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("Deve marcar 'Tags' como ativo quando a rota é uma tag específica", () => {
    // Arrange
    mockUsePathname.mockReturnValue("/tags/react");

    // Act
    renderWithTheme(<Header />);

    // Assert
    expect(
      screen.getByRole("link", { name: "Tags", hidden: true }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Posts", hidden: true }),
    ).not.toHaveAttribute("aria-current");
  });
});
