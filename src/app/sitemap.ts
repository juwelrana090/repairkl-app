import type { MetadataRoute } from "next";
import { buildSitemap, loadSitemapSources } from "@/lib/seo/sitemapSource";

// Keep the sitemap fresh without a redeploy: generated at build, then
// revalidated hourly so newly published posts appear within the hour.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(await loadSitemapSources());
}
