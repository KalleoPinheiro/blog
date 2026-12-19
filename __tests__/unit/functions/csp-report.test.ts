import { describe, expect, it } from "vitest";
import { onRequestPost } from "../../../functions/csp-report";

describe("Dado a Pages Function /csp-report", () => {
  it("Deve responder 204 sem corpo quando o navegador envia um relatório CSP", async () => {
    // Act
    const response = onRequestPost();

    // Assert
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });
});
