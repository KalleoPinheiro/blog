"use client";

import { ThemeToggle, useTheme } from "@still-void/ui/react/client";

export function HeaderThemeToggle() {
  const { mode } = useTheme();
  const themeWord = mode === "dark" ? "Light" : "Dark";
  // 44x44px de alvo de toque; inline porque `.sv-header__link` da lib não
  // tem @layer e venceria uma utility.
  return (
    <ThemeToggle
      aria-label={`${themeWord}. Alternar tema`}
      style={{ minWidth: "44px", minHeight: "44px", justifyContent: "center" }}
    />
  );
}
