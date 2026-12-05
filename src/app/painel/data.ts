import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CatalogData, Item } from "@/lib/catalog";

export type PanelCatalog = CatalogData & {
  id: string;
  trial_ends_at: string;
  subscription: "trial" | "active" | "overdue" | "canceled";
  plan_period: "mensal" | "anual" | null;
  paid_until: string | null;
};

export async function loadPanel() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: c } = await supabase
    .from("catalogs")
    .select("id, line, profile, slug, name, tagline, color, cover_path, avatar_path, links, creci, view_mode, agenda_linked, trial_ends_at, subscription, plan_period, paid_until")
    .eq("owner_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!c) return { user, catalog: null };
  const { data: items } = await supabase
    .from("catalog_items")
    .select("id, name, price, detail, photos")
    .eq("catalog_id", c.id)
    .order("position")
    .order("created_at");
  const catalog: PanelCatalog = { ...(c as Omit<PanelCatalog, "items">), links: c.links ?? {}, items: (items ?? []) as Item[] };
  const editable = catalog.subscription === "active" || new Date(catalog.trial_ends_at).getTime() > Date.now();
  return { user, catalog, editable };
}
