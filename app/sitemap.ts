import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work", "/resume", ...projects.map((p) => `/work/${p.slug}`)].map((path) => ({ url: siteUrl + path }));
}
