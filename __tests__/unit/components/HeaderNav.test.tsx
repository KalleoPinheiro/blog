import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderNav } from "@/components/HeaderNav";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

import { usePathname } from "next/navigation";

const mockUsePathname = vi.mocked(usePathname);

function renderNav() {
  const utils = render(
    <div>
      <HeaderNav />
      <p>fora do menu</p>
    </div>,
  );
  const toggle = screen.getByRole("button", { name: "Abrir menu" });
  return { ...utils, toggle };
}

beforeEach(() => {
  mockUsePathname.mockReturnValue("/");
});

describe("Dado o menu de navegação no mobile", () => {
  it("Deve começar fechado, com aria-expanded e aria-controls apontando para o nav", () => {
    // Arrange & Act
    const { toggle } = renderNav();

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    const nav = document.getElementById(
      toggle.getAttribute("aria-controls") ?? "",
    );
    expect(nav?.tagName).toBe("NAV");
    expect(nav).toHaveAttribute("data-open", "false");
  });

  it("Deve abrir, trocar o ícone para X e levar o foco ao primeiro link quando o botão é tocado", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle } = renderNav();

    // Act
    await user.click(toggle);

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Fechar menu");
    expect(toggle.querySelector("[data-icon-name='x']")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Posts" })).toHaveFocus();
  });

  it("Deve fechar com Esc e devolver o foco ao botão", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle } = renderNav();
    await user.click(toggle);

    // Act
    await user.keyboard("{Escape}");

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Abrir menu");
    expect(toggle).toHaveFocus();
  });

  it("Deve fechar quando o toque é fora do menu", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle } = renderNav();
    await user.click(toggle);

    // Act
    await user.click(screen.getByText("fora do menu"));

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("Deve continuar aberto quando o toque é dentro do menu", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle } = renderNav();
    await user.click(toggle);

    // Act
    await user.pointer({
      keys: "[MouseLeft]",
      target: screen.getByRole("navigation"),
    });

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("Deve fechar o menu ao navegar para outra rota", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle, rerender } = renderNav();
    await user.click(toggle);

    // Act
    mockUsePathname.mockReturnValue("/tags");
    rerender(
      <div>
        <HeaderNav />
        <p>fora do menu</p>
      </div>,
    );

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("Deve fechar o menu ao tocar no link da página atual", async () => {
    // Arrange
    const user = userEvent.setup();
    const { toggle } = renderNav();
    await user.click(toggle);

    // Act — a rota não muda, então só o clique pode fechar.
    await user.click(screen.getByRole("link", { name: "Posts" }));

    // Assert
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("Deve ter alvo de toque de 44x44px no botão", () => {
    // Arrange & Act
    const { toggle } = renderNav();

    // Assert
    expect(toggle.style.width).toBe("44px");
    expect(toggle.style.height).toBe("44px");
  });
});
