export interface ContentEnv {
  NODE_ENV?: string;
}

/**
 * Drafts exist only outside production (`pnpm dev`, tests). Every production
 * build, Cloudflare Pages previews included, leaves them out.
 */
export function includeDrafts(env: ContentEnv = process.env): boolean {
  return env.NODE_ENV !== "production";
}
