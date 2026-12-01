import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// The pastor portal is kept out of search by its noindex tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(siteUrl && { sitemap: `${siteUrl}/sitemap.xml` }),
  };
}
