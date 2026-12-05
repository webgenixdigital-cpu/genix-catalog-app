import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { subdomainOf, ROOT_DOMAIN, isLocalHost } from "@/lib/catalog";

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host");
  const sub = subdomainOf(host);
  if (sub) return catalogSubdomain(request, sub, host);
  return updateSession(request);
}

/**
 * <slug>.genixcatalog.app.br → catálogo público (rewrite para /c/<slug>), sem sessão nem cookie.
 * Arquivos, /_next e /api seguem sem rewrite; qualquer outra rota vai para o domínio principal.
 */
function catalogSubdomain(request: NextRequest, sub: string, host: string | null) {
  const { pathname, search } = request.nextUrl;
  const main = host && isLocalHost(host) ? `http://localhost${host.includes(":") ? `:${host.split(":")[1]}` : ""}` : `https://${ROOT_DOMAIN}`;
  if (sub === "reserved") return NextResponse.redirect(`${main}${pathname}${search}`, 308);
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/c/${sub}`;
    return NextResponse.rewrite(url);
  }
  if (/^\/(_next|api)\//.test(pathname) || /\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();
  return NextResponse.redirect(`${main}${pathname}${search}`, 308);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
