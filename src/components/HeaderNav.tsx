"use client";

import { headerClasses, Icon } from "@still-void/ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

const NAV = [
  { href: "/", label: "Posts" },
  { href: "/tags", label: "Tags" },
  { href: "/sobre", label: "Sobre" },
  { href: "/rss.xml", label: "RSS" },
];

/** WCAG 2.5.5 (AAA) / Apple HIG: alvo de toque de 44x44px no mobile. */
const TOUCH_TARGET = { width: "44px", height: "44px" } as const;

function isActive(href: string, pathname: string | null): boolean {
  if (href === "/")
    return pathname === "/" || !!pathname?.startsWith("/posts/");
  return pathname === href || !!pathname?.startsWith(`${href}/`);
}

/**
 * Menu do header. No desktop (> 640px) o CSS da lib mostra o `<nav>` sempre e
 * esconde o botão. No mobile, um botão de disclosure abre o painel. O
 * `<details>` nativo que havia antes não fecha com Esc, nem com toque fora,
 * nem ao navegar — por isso o estado é controlado aqui.
 *
 * O wrapper recebe `open` como atributo porque é o seletor que a lib usa para
 * desenhar o painel (`.sv-header__nav-toggle[open] .sv-header__nav`).
 */
export function HeaderNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navId = useId();

  // Navegou: fecha. Comparar com a rota anterior durante o render é o padrão
  // do React para estado derivado de prop, sem efeito extra.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    navRef.current?.querySelector<HTMLElement>("a")?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={headerClasses.navToggle}
      {...(open ? { open: true } : {})}
    >
      <button
        ref={toggleRef}
        type="button"
        className={headerClasses.navSummary}
        style={TOUCH_TARGET}
        aria-expanded={open}
        aria-controls={navId}
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={open ? "x" : "menu"} />
      </button>
      <nav
        ref={navRef}
        id={navId}
        aria-label="Principal"
        data-open={open}
        className={headerClasses.nav}
        // Fechado, some no mobile. Inline porque o CSS da lib não tem @layer e
        // venceria uma utility; no desktop o `display: flex !important` da lib
        // vence este inline e o nav fica sempre visível.
        style={open ? undefined : { display: "none" }}
      >
        {NAV.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? headerClasses.linkActive : headerClasses.link}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
