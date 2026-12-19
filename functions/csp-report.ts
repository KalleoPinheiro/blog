/**
 * Cloudflare Pages Function for `POST /csp-report`. A static export has no
 * POST route handlers, so the CSP report endpoint the headers point to lives
 * here. Same behaviour as before: answer 204, never read or store the body.
 */
import { discardCspReport } from "../src/lib/security-headers";

export function onRequestPost(): Response {
  return discardCspReport();
}
