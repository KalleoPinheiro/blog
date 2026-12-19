import type { NextConfig } from "next";

/**
 * Static export for Cloudflare Pages: `next build` writes the site to `out/`.
 * `headers()` does not run in an export. The security headers live in
 * `public/_headers`, checked against `src/lib/security-headers.ts` by a test.
 */
const nextConfig: NextConfig = {
  output: "export",
  reactCompiler: true,
};

export default nextConfig;
