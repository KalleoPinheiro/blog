import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Auditoria de usabilidade de 21/12/2026: destaque e pills ilegíveis, capa
 * fora dos cards, menu mobile que não fecha, header transparente e busca.
 * Cada bloco abaixo trava um item, em 390px e 1440px, nos dois temas.
 */

const SITE = "https://blog.kalleopinheiro.com.br";
const WITH_COVER = "/posts/agente-ui-ou-api";
const WITHOUT_COVER = "/posts/rsc-mental-model";
const COVER_ALT =
  "Ilustração escura: à esquerda uma tela de checkout abstrata com botão laranja, à direita um fluxo de nós de API, e um cursor luminoso entre os dois caminhos.";

const VIEWPORTS = [
  { width: 390, height: 844, name: "mobile" },
  { width: 1440, height: 900, name: "desktop" },
] as const;
const THEMES = ["dark", "light"] as const;
const MOBILE = VIEWPORTS[0];

async function useTheme(page: Page, theme: (typeof THEMES)[number]) {
  await page.addInitScript((mode) => {
    localStorage.setItem("qt-theme", JSON.stringify({ mode, accent: "cyan" }));
  }, theme);
}

test.describe("Dado o contraste e a legibilidade", () => {
  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const path of ["/", WITH_COVER, WITHOUT_COVER, "/tags"]) {
        test(`Deve passar o contraste do axe em ${viewport.name} ${theme} ${path}`, async ({
          page,
        }) => {
          await page.setViewportSize(viewport);
          await useTheme(page, theme);
          await page.goto(path);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme,
          );

          const results = await new AxeBuilder({ page })
            .withRules(["color-contrast"])
            .analyze();
          expect(
            results.violations,
            JSON.stringify(results.violations, null, 2),
          ).toEqual([]);
        });
      }
    }
  }

  test("Deve desenhar a borda em gradiente atrás do texto, não por cima", async ({
    page,
  }) => {
    // Causa raiz do destaque, pills, logo e avatar ilegíveis: o ::before da
    // borda é absolute e pintava acima do texto. Só a máscara o deixava
    // vazado; num renderizador que não aplica mask-composite, ele cobria o
    // conteúdo. Atrás do texto (z-index -1 num contexto isolado) não cobre.
    for (const path of ["/", WITH_COVER]) {
      await page.goto(path);
      const layers = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(".gradient-border, .sv-gradient-border"),
        ).map((element) => ({
          isolation: getComputedStyle(element).isolation,
          zIndex: getComputedStyle(element, "::before").zIndex,
        })),
      );
      expect(layers.length).toBeGreaterThan(0);
      for (const layer of layers) {
        expect(layer).toEqual({ isolation: "isolate", zIndex: "-1" });
      }
    }
  });
});

test.describe("Dado o post mais recente na home", () => {
  for (const viewport of VIEWPORTS) {
    test(`Deve mostrar capa, título, resumo, data e leitura no destaque em ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const card = page.locator(".sv-featured-card");

      await expect(
        card.getByRole("heading", {
          name: "O agente deve usar a UI ou ir direto à API?",
        }),
      ).toBeVisible();
      await expect(card.getByText(/Devon Govett perguntou/)).toBeVisible();
      await expect(card.getByText("21 Dez 2026")).toBeVisible();
      await expect(card.getByText("6 min")).toBeVisible();

      const cover = card.getByRole("img", { name: COVER_ALT });
      await expect(cover).toBeVisible();
      const box = await cover.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(16 / 9, 1);
      expect(
        await cover.evaluate((img: HTMLImageElement) => img.naturalWidth),
      ).toBe(1600);

      // O título do destaque aparece na primeira tela.
      const title = await card.locator("h2").boundingBox();
      expect(
        (title?.y ?? Number.POSITIVE_INFINITY) + (title?.height ?? 0),
      ).toBeLessThanOrEqual(viewport.height);
    });
  }

  test("Deve manter cards sem capa sem imagem e sem espaço vazio", async ({
    page,
  }) => {
    await page.goto("/");
    const cards = page.locator(".sv-post-grid .sv-post-card");
    await expect(cards.first()).toBeVisible();
    for (const card of await cards.all()) {
      if ((await card.locator("img").count()) > 0) continue;
      const first = await card.evaluate(
        (element) => element.firstElementChild?.className ?? "",
      );
      expect(first).toContain("sv-post-card__meta");
    }
  });
});

test.describe("Dado as tags sociais", () => {
  test("Deve apontar og:image e twitter:image para a capa absoluta", async ({
    page,
  }) => {
    await page.goto(WITH_COVER);
    const cover = `${SITE}/covers/agente-ui-ou-api.webp`;
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      cover,
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      cover,
    );
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
      "content",
      COVER_ALT,
    );
  });

  test("Deve usar a imagem gerada do blog quando o post não tem capa", async ({
    page,
  }) => {
    await page.goto(WITHOUT_COVER);
    const image = `${SITE}${WITHOUT_COVER}/opengraph-image/post`;
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      image,
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      image,
    );
  });
});

test.describe("Dado o menu no mobile", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await page.goto(WITH_COVER);
  });

  test("Deve abrir com o ícone X, focar o primeiro link e fechar com Esc", async ({
    page,
  }) => {
    const toggle = page.getByRole("button", { name: "Abrir menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Tags" }),
    ).toBeHidden();

    await toggle.click();
    const close = page.getByRole("button", { name: "Fechar menu" });
    await expect(close).toHaveAttribute("aria-expanded", "true");
    await expect(close.locator('[data-icon-name="x"]')).toHaveCount(1);
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Posts" }),
    ).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Tags" }),
    ).toBeHidden();
  });

  test("Deve fechar ao tocar fora do menu", async ({ page }) => {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Tags" }),
    ).toBeVisible();

    await page.mouse.click(195, 600);
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Tags" }),
    ).toBeHidden();
  });

  test("Deve fechar ao navegar", async ({ page }) => {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Tags" })
      .click();
    await page.waitForURL("**/tags");
    await expect(
      page.getByRole("button", { name: "Abrir menu" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  test("Deve ter alvos de toque de pelo menos 44x44px", async ({ page }) => {
    await page.getByRole("button", { name: "Abrir menu" }).click();
    const targets = [
      page.getByRole("banner").getByRole("link", { name: /^k\./ }),
      page.getByRole("button", { name: "Fechar menu" }),
      page.getByRole("button", { name: "Buscar posts" }),
      page.getByRole("button", { name: /alternar tema/i }),
      ...["Posts", "Tags", "Sobre", "RSS"].map((name) =>
        page.getByRole("navigation").getByRole("link", { name, exact: true }),
      ),
    ];
    for (const target of targets) {
      const box = await target.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("Deve ter pills de tag com 44px de altura", async ({ page }) => {
    await page.goto("/");
    const pills = page.locator('aside a[href^="/tags/"]');
    expect(await pills.count()).toBeGreaterThan(0);
    for (const pill of await pills.all()) {
      const box = await pill.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("Dado o header fixo", () => {
  for (const theme of THEMES) {
    test(`Deve ter fundo opaco ao rolar no tema ${theme}`, async ({ page }) => {
      await page.setViewportSize(MOBILE);
      await useTheme(page, theme);
      await page.goto(WITH_COVER);
      await page.mouse.wheel(0, 1200);
      await expect(page.locator("header").first()).toHaveClass(/sv-glass/);

      const colors = await page.evaluate(() => ({
        header: getComputedStyle(document.querySelector("header") as Element)
          .backgroundColor,
        body: getComputedStyle(document.body).backgroundColor,
      }));
      expect(colors.header).toBe(colors.body);
      expect(colors.header).not.toMatch(/rgba\(.*,\s*0(\.\d+)?\)$/);
    });
  }
});

test.describe("Dado o diálogo de busca", () => {
  for (const viewport of VIEWPORTS) {
    test(`Deve caber na tela com resultados abertos em ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await page.getByRole("button", { name: "Buscar posts" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Buscar posts").fill("agente");
      await expect(
        dialog.getByRole("link", {
          name: /O agente deve usar a UI ou ir direto à API/,
        }),
      ).toBeVisible();

      const box = await dialog.boundingBox();
      expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
        viewport.height,
      );
      await expect(
        dialog.getByRole("heading", { name: "Buscar posts" }),
      ).toBeInViewport();

      const marked = await dialog.locator("mark").allTextContents();
      expect(marked.length).toBeGreaterThan(0);
      for (const text of marked) {
        expect(text.length).toBeGreaterThan(1);
      }
    });
  }
});
