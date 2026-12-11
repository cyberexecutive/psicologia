import { createFileRoute } from "@tanstack/react-router";
import { getSiteUrl } from "@/lib/seo";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { fetchRawSiteData } = await import("@/lib/supabase.server");
        const siteData = await fetchRawSiteData(false);
        const base = getSiteUrl();

        const urls: Array<{ loc: string; priority: string; lastmod?: string }> = [
          { loc: `${base}/`, priority: "1.0" },
          { loc: `${base}/sobre`, priority: "0.8" },
          { loc: `${base}/especialidades`, priority: "0.9" },
          { loc: `${base}/agendamento`, priority: "0.9" },
          { loc: `${base}/blog`, priority: "0.8" },
          { loc: `${base}/contato`, priority: "0.7" },
        ];

        for (const service of siteData.services.filter((s) => s.active)) {
          urls.push({
            loc: `${base}/especialidades/${encodeURIComponent(service.id)}`,
            priority: "0.8",
          });
        }

        for (const post of siteData.posts.filter((p) => p.status === "Publicado")) {
          urls.push({
            loc: `${base}/blog/${encodeURIComponent(post.slug)}`,
            priority: "0.7",
            ...(post.published_at ? { lastmod: post.published_at.slice(0, 10) } : {}),
          });
        }

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((u) =>
            [
              "  <url>",
              `    <loc>${escapeXml(u.loc)}</loc>`,
              u.lastmod ? `    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : null,
              `    <priority>${u.priority}</priority>`,
              "  </url>",
            ]
              .filter(Boolean)
              .join("\n"),
          ),
          "</urlset>",
        ].join("\n");

        return new Response(xml, {
          status: 200,
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=300",
          },
        });
      },
    },
  },
});
