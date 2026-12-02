import type { Metadata } from "next";

export const siteName = "Grace Apostolic Faith Church Trust";
export const siteDescription =
  "A Christ-centered church committed to worship, fellowship, prayer and sharing the love of Jesus Christ with our community.";

// The live address. Without it, canonical links and the sitemap are left out.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl =
  // "||", not "??": a blank value must fall back to Vercel's own address.
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  (vercel ? `https://${vercel}` : undefined);

/** Metadata for one public page. */
export function pageMeta(
  title: string | undefined,
  description: string,
  path: string,
  image = "/images/gafcbanner.jpeg"
): Metadata {
  return {
    ...(title && { title }),
    description,
    ...(siteUrl && { alternates: { canonical: path } }),
    openGraph: {
      type: "website",
      siteName,
      title: title ?? siteName,
      description,
      // A site-relative image or URL only works once the live address is known.
      ...((siteUrl || image.startsWith("http")) && { images: [image] }),
      ...(siteUrl && { url: path }),
    },
  };
}
