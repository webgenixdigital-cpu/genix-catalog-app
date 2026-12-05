import { createPublicClient } from "@/lib/supabase/public";
import type { CatalogData } from "@/lib/catalog";

const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  const { data } = await createPublicClient().rpc("public_catalog", { p_slug: params.slug });
  const c = data as CatalogData | null;
  if (!c) return new Response("Não encontrado", { status: 404 });
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${esc(c.name)}`, `ORG:${esc(c.name)}`];
  const tel = c.links.wa || c.links.tel;
  if (tel) lines.push(`TEL;TYPE=CELL:${tel.replace(/[^\d+]/g, "")}`);
  if (c.links.mail) lines.push(`EMAIL:${esc(c.links.mail)}`);
  lines.push(`URL:https://${c.slug}.genixcatalog.app.br`);
  if (c.tagline) lines.push(`NOTE:${esc(c.tagline)}`);
  lines.push("END:VCARD");
  return new Response(lines.join("\r\n"), {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `attachment; filename="${c.slug}.vcf"` },
  });
}
