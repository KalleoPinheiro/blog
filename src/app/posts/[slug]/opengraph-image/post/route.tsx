import { ImageResponse } from "next/og";
import { getPost, getVisiblePosts } from "@/lib/content/load";
import { POST_OG_SIZE } from "@/lib/content/seo";
import { CATEGORIES } from "@/lib/posts";
import { site } from "@/lib/site";

/**
 * `/posts/<slug>/opengraph-image/post`, the URL the old `generateImageMetadata`
 * file published. A plain GET handler keeps it: with `output: "export"`, Next
 * 16.5 drops the slug from the params it generates for that convention.
 * `postMetadata` declares the image in the page head.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getVisiblePosts().map((post) => ({ slug: post.slug }));
}

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  const { slug } = await params;
  const post = getPost(slug);
  const title = post?.title ?? site.name;
  const category = post ? CATEGORIES[post.category].label : "";
  const meta = post ? `${post.dateLabel} · ${post.readMin} min` : site.name;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0A0A0C",
        color: "#EDEDF0",
        padding: "72px",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 22,
          letterSpacing: 4,
          color: "#8B8B96",
        }}
      >
        {site.name.toUpperCase()}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            color: "#7dcec8",
            marginBottom: 20,
          }}
        >
          {category}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 60,
            fontWeight: 650,
            lineHeight: 1.12,
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 24, color: "#8B8B96" }}>
        {meta}
      </div>
    </div>,
    { ...POST_OG_SIZE },
  );
}
