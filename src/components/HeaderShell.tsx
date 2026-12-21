"use client";

import { header } from "@still-void/ui/react";
import { type ReactNode, useEffect, useState } from "react";

/** Fundo sólido sempre; borda do vidro ao rolar. O resto da barra vem do servidor. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 ${scrolled ? "sv-glass" : ""}`}
      // Fundo sólido desde o HTML do servidor: antes, sem rolar (ou antes da
      // hidratação), o header era transparente e o texto passava por baixo dos
      // botões. O `background-color` inline vence o fundo translúcido do
      // `.sv-glass`; do vidro fica só a borda inferior depois de rolar.
      style={{ backgroundColor: "var(--sv-bg)" }}
    >
      <div className={`${header({ glass: false })} max-w-[1200px] mx-auto`}>
        {children}
      </div>
    </header>
  );
}
