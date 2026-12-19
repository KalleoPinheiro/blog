import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SobrePage from "@/app/sobre/page";

describe("Dado a página /sobre depois da saída da Vercel", () => {
  it("Deve dizer que a revisão acontece no PR e que o merge publica", () => {
    // Arrange & Act
    render(<SobrePage />);

    // Assert
    expect(
      screen.getByText(/A revisão acontece no pull request; o merge publica\./),
    ).toBeInTheDocument();
  });

  it("Deve deixar de citar o preview da Vercel quando o host é o Cloudflare Pages", () => {
    // Arrange & Act
    const { container } = render(<SobrePage />);

    // Assert
    expect(container.textContent).not.toMatch(/Vercel/);
  });
});
