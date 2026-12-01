import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { supabase } from "@/lib/supabaseClient";

export const revalidate = 3600;

const pages = [
  "", "/about", "/events", "/testimonials", "/hit-songs", "/ministries",
  "/monthly-promise", "/blog", "/prayer-request", "/watch-online",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteUrl) return [];

  const { data: posts } = await supabase
    .from("blogs")
    .select("slug, published_at");

  return [
    ...pages.map((path) => ({ url: `${siteUrl}${path}` })),
    ...(posts ?? []).map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: post.published_at,
    })),
  ];
}
