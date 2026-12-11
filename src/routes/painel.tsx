import { Outlet, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AdminAuthGate } from "@/components/app/AdminAuthGate";
import { BRAND } from "@/lib/brand";
import { siteDataQueryOptions } from "@/lib/queries";
import { noindexMeta } from "@/lib/seo";

export const Route = createFileRoute("/painel")({
  head: () => noindexMeta("Gestão", "/painel"),
  component: PainelLayoutRoute,
});

function PainelLayoutRoute() {
  const { data } = useSuspenseQuery(siteDataQueryOptions());
  return (
    <AdminAuthGate brandName={data.settings.name || BRAND.name}>
      <Outlet />
    </AdminAuthGate>
  );
}
