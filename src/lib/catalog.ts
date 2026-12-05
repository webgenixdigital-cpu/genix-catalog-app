// Tipos, regras das linhas e endereços do Genix Catalog.
// Leve (sem dependências): pode ir para o middleware, servidor e navegador.

export type Line = "beauty" | "vitrine" | "atacado" | "pro";
export type Profile = "servicos" | "corretor";
export type ViewMode = "lista" | "cards" | "semfoto";
export type LinkKey = "wa" | "tel" | "ig" | "rota" | "mail" | "site";
export type Links = Partial<Record<LinkKey, string>>;

export type Item = { id?: string; name: string; price: string; detail: string; photos: string[] };

export type CatalogData = {
  line: Line;
  profile: Profile;
  slug: string;
  name: string;
  tagline: string;
  color: string;
  cover_path: string | null;
  avatar_path: string | null;
  links: Links;
  creci: string;
  view_mode: ViewMode;
  agenda_linked: boolean;
  items: Item[];
};

export const LINES: Record<Line, { name: string; who: string; monthly: number; yearly: number; cta: string; defaultView: ViewMode; detailLabel: string }> = {
  beauty: { name: "Genix Beauty", who: "Salões, barbearias, estética, unhas e sobrancelha", monthly: 27.99, yearly: 279.9, cta: "Agendar pelo WhatsApp", defaultView: "lista", detailLabel: "Duração" },
  vitrine: { name: "Genix Vitrine", who: "Até 30 produtos: doces, artesanato, moda, cosméticos", monthly: 47.99, yearly: 479.9, cta: "Enviar pedido pelo WhatsApp", defaultView: "cards", detailLabel: "Detalhe" },
  atacado: { name: "Genix Atacado", who: "Representantes comerciais e atacadistas", monthly: 197.99, yearly: 1979.9, cta: "Enviar pedido ao representante", defaultView: "lista", detailLabel: "Código" },
  pro: { name: "Genix Pro", who: "Autônomos, profissionais liberais e corretores de imóveis", monthly: 27.99, yearly: 279.9, cta: "Pedir orçamento pelo WhatsApp", defaultView: "lista", detailLabel: "Detalhe" },
};
export const LINE_ORDER: Line[] = ["beauty", "vitrine", "atacado", "pro"];

export const TRIAL_DAYS = 7;
export const VITRINE_MAX_ITEMS = 30;
export const maxPhotos = (line: Line, profile: Profile) => (line === "pro" && profile === "corretor" ? 5 : 1);

export const LINK_FIELDS: { key: LinkKey; label: string; placeholder: string }[] = [
  { key: "wa", label: "WhatsApp", placeholder: "(35) 99999-0000" },
  { key: "tel", label: "Telefone", placeholder: "(35) 3421-0000" },
  { key: "ig", label: "Instagram", placeholder: "instagram.com/seuperfil" },
  { key: "rota", label: "Link de rota (Google Maps ou Waze)", placeholder: "https://maps.app.goo.gl/..." },
  { key: "mail", label: "E-mail", placeholder: "contato@seunegocio.com.br" },
  { key: "site", label: "Site", placeholder: "www.seunegocio.com.br" },
];

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Endereços --------------------------------------------------------------

export const ROOT_DOMAIN = "genixcatalog.app.br";

export const RESERVED_SLUGS: readonly string[] = [
  "www", "app", "api", "painel", "admin", "genix", "mail", "email", "blog", "ajuda", "suporte",
  "status", "cdn", "docs", "static", "c", "entrar", "cadastro", "auth",
];

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 40);
}

export function isValidSlug(slug: string | null | undefined): slug is string {
  return !!slug && SLUG_RE.test(slug) && !slug.includes("--") && !RESERVED_SLUGS.includes(slug);
}

export function isLocalHost(host: string) {
  const h = host.toLowerCase().split(":")[0];
  return h === "localhost" || h === "127.0.0.1" || h.endsWith(".localhost");
}

/** Link público: https://<slug>.genixcatalog.app.br (local: http://<slug>.localhost:<porta>) */
export function catalogUrl(slug: string, origin?: string | null) {
  if (origin) {
    try {
      const u = new URL(origin);
      if (isLocalHost(u.host)) return `${u.protocol}//${slug}.localhost${u.port ? `:${u.port}` : ""}`;
    } catch {
      /* segue para produção */
    }
  }
  return `https://${slug}.${ROOT_DOMAIN}`;
}
export const catalogLabel = (slug: string) => `${slug}.${ROOT_DOMAIN}`;

/** Host → slug do catálogo; null = domínio principal; "reserved" = subdomínio reservado/inválido */
export function subdomainOf(host: string | null | undefined): string | null | "reserved" {
  if (!host) return null;
  const h = host.toLowerCase().split(":")[0];
  let sub: string | null = null;
  if (h.endsWith(`.${ROOT_DOMAIN}`)) sub = h.slice(0, -(ROOT_DOMAIN.length + 1));
  else if (h.endsWith(".localhost")) sub = h.slice(0, -".localhost".length);
  if (!sub) return null;
  return isValidSlug(sub) ? sub : "reserved";
}

/** URL pública de uma foto do bucket catalog-photos */
export function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog-photos/${path}`;
}

/** Link de cada botão de contato */
export function linkHref(key: LinkKey, raw: string) {
  const v = raw.trim();
  const digits = v.replace(/\D/g, "");
  const withProto = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`);
  switch (key) {
    case "wa": return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
    case "tel": return `tel:+${digits.length <= 11 ? `55${digits}` : digits}`;
    case "mail": return `mailto:${v}`;
    case "ig": return v.startsWith("@") ? `https://instagram.com/${v.slice(1)}` : withProto(v);
    default: return withProto(v);
  }
}

/** Dias de acesso grátis que faltam (0 = acabou) */
export function trialDaysLeft(trialEndsAt: string, now = Date.now()) {
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - now) / 86_400_000));
}
