import type { Metadata } from "next";
import { CatalogView } from "@/components/catalog/catalog-view";
import { photoUrl, type CatalogData } from "@/lib/catalog";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 60;

async function load(slug: string) {
  const { data } = await createPublicClient().rpc("public_catalog", { p_slug: slug });
  return (data ?? null) as CatalogData | null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await load(params.slug);
  if (!c) return { title: "Catálogo indisponível", robots: { index: false } };
  const img = photoUrl(c.cover_path) ?? photoUrl(c.avatar_path);
  return { title: { absolute: c.name }, description: c.tagline || undefined, openGraph: { title: c.name, description: c.tagline, images: img ? [img] : undefined } };
}

export default async function Page({ params }: { params: { slug: string } }) {
  const c = await load(params.slug);
  if (!c) {
    return (
      <main className="grid min-h-screen place-items-center px-6 text-center">
        <div>
          <h1 className="text-3xl">Catálogo indisponível</h1>
          <p className="mt-2 text-muted-foreground">Este catálogo não está no ar no momento.</p>
          <a href="https://genixcatalog.app.br" className="mt-6 inline-block font-semibold text-sage-dark underline">Conheça o Genix Catalog</a>
        </div>
      </main>
    );
  }
  return (
    <main className="mx-auto min-h-screen max-w-[480px] bg-ivory shadow-sm">
      <CatalogView data={c} />
    </main>
  );
}
