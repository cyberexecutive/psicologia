import { brandAssets } from "@/assets";
import { BRAND } from "./brand";
import type { Post } from "./types";

export function getSiteUrl(): string {
  const configured =
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SITE_URL"]) ||
    (typeof process !== "undefined" ? process.env?.["VITE_SITE_URL"] : undefined) ||
    "http://localhost:3000";
  return String(configured).replace(/\/+$/, "");
}

export function buildCanonicalUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalized === "/" ? "" : normalized}`;
}

export function meta(
  title: string,
  description: string,
  path: string,
  options?: {
    noindex?: boolean;
    ogType?: "website" | "article";
    image?: string;
  },
) {
  const fullTitle = title.includes(BRAND.name) ? title : `${title} | ${BRAND.name}`;
  const canonical = buildCanonicalUrl(path);
  const imageUrl = options?.image
    ? options.image.startsWith("http")
      ? options.image
      : `${getSiteUrl()}${options.image}`
    : `${getSiteUrl()}${brandAssets.banner.publicPath}`;

  const tags: Array<Record<string, string>> = [
    { title: fullTitle },
    { name: "description", content: description },
    { property: "og:title", content: fullTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: options?.ogType ?? "website" },
    { property: "og:url", content: canonical },
    { property: "og:site_name", content: BRAND.name },
    { property: "og:locale", content: "pt_BR" },
    { property: "og:image", content: imageUrl },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
  ];

  if (options?.noindex) {
    tags.push({ name: "robots", content: "noindex,nofollow" });
  }

  return {
    meta: tags,
    links: [{ rel: "canonical", href: canonical }],
  };
}

export function noindexMeta(sectionTitle: string, path: string) {
  return meta(`${sectionTitle} · Painel`, `Painel administrativo privado da ${BRAND.name}.`, path, {
    noindex: true,
  });
}

export function buildArticleJsonLd(post: Post, path: string) {
  const canonical = buildCanonicalUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary || post.title,
    url: canonical,
    datePublished: post.published_at ?? undefined,
    image: post.cover_signed_url || `${getSiteUrl()}${brandAssets.banner.publicPath}`,
    author: {
      "@type": "Organization",
      name: BRAND.name,
    },
    publisher: {
      "@type": "Organization",
      name: BRAND.name,
      logo: {
        "@type": "ImageObject",
        url: `${getSiteUrl()}${brandAssets.logo.publicPath}`,
      },
    },
  };
}
