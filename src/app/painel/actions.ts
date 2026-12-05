"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LINK_FIELDS, maxPhotos, VITRINE_MAX_ITEMS, type Item, type Links, type Profile, type ViewMode } from "@/lib/catalog";

export type SavePayload = {
  id: string;
  profile: Profile;
  name: string;
  tagline: string;
  color: string;
  cover_path: string | null;
  avatar_path: string | null;
  links: Links;
  creci: string;
  view_mode: ViewMode;
  items: Item[];
};

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function saveCatalog(p: SavePayload): Promise<{ ok: true; items: Item[] } | { ok: false; error: string }> {
  const supabase = createClient();
  const { data: c } = await supabase.from("catalogs").select("id, line").eq("id", p.id).maybeSingle();
  if (!c) return { ok: false, error: "Catálogo não encontrado." };

  const name = clip(p.name, 80);
  if (name.length < 2) return { ok: false, error: "Digite o nome do espaço." };
  const links: Links = {};
  for (const f of LINK_FIELDS) {
    const v = clip(p.links?.[f.key], 200);
    if (v) links[f.key] = v;
  }
  const profile: Profile = c.line === "pro" && p.profile === "corretor" ? "corretor" : "servicos";
  const max = maxPhotos(c.line, profile);
  const own = (path: string | null) => (path && path.startsWith(`${p.id}/`) ? path : null);

  const { error } = await supabase
    .from("catalogs")
    .update({
      profile,
      name,
      tagline: clip(p.tagline, 140),
      color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#334539",
      cover_path: own(p.cover_path),
      avatar_path: own(p.avatar_path),
      links,
      creci: profile === "corretor" ? clip(p.creci, 40) : "",
      view_mode: ["lista", "cards", "semfoto"].includes(p.view_mode) ? p.view_mode : "lista",
    })
    .eq("id", p.id);
  if (error) return { ok: false, error: "Não foi possível salvar. Se os 7 dias grátis terminaram, ative a assinatura." };

  const items = (p.items ?? [])
    .slice(0, c.line === "vitrine" ? VITRINE_MAX_ITEMS : 500)
    .map((it, i) => ({
      ...(it.id ? { id: it.id } : {}),
      catalog_id: p.id,
      position: i,
      name: clip(it.name, 120) || "Item",
      price: clip(it.price, 40),
      detail: clip(it.detail, 160),
      photos: (it.photos ?? []).filter((x) => typeof x === "string" && x.startsWith(`${p.id}/`)).slice(0, max),
    }));

  const keep = items.filter((i) => "id" in i).map((i) => (i as { id: string }).id);
  let del = supabase.from("catalog_items").delete().eq("catalog_id", p.id);
  if (keep.length) del = del.not("id", "in", `(${keep.join(",")})`);
  const { error: e1 } = await del;
  const withId = items.filter((i) => "id" in i);
  const noId = items.filter((i) => !("id" in i));
  const { error: e2 } = withId.length ? await supabase.from("catalog_items").upsert(withId) : { error: null };
  const { error: e3 } = noId.length ? await supabase.from("catalog_items").insert(noId) : { error: null };
  if (e1 || e2 || e3) return { ok: false, error: "O cartão foi salvo, mas alguns itens não. Tente de novo." };

  const { data: fresh } = await supabase.from("catalog_items").select("id, name, price, detail, photos").eq("catalog_id", p.id).order("position");
  revalidatePath("/painel");
  return { ok: true, items: (fresh ?? []) as Item[] };
}
