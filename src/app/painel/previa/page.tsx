import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CatalogView, PhoneFrame } from "@/components/catalog/catalog-view";
import { catalogLabel } from "@/lib/catalog";
import { loadPanel } from "../data";

export const metadata: Metadata = { title: "Prévia", robots: { index: false, follow: false } };

export default async function Page() {
  const panel = await loadPanel();
  if (!panel?.catalog) redirect("/painel");
  const c = panel.catalog;
  const active = c.subscription === "active";
  return (
    <main className="mx-auto grid max-w-[1100px] items-start gap-8 px-[max(5vw,16px)] py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <h1 className="text-4xl">Prévia do seu catálogo</h1>
        <p className="mt-3">Este é o catálogo como o seu cliente vai ver. A prévia é grátis, leva marca d&apos;água e não aparece no Google.</p>
        <p className="mt-2 text-sm text-muted-foreground">Mudou algo? Volte, edite e gere outra quantas vezes quiser.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/painel" className="inline-flex h-11 items-center rounded-full border border-input px-5 font-semibold">Voltar e editar</Link>
          {active ? (
            <a href={`https://${catalogLabel(c.slug)}`} className="inline-flex h-11 items-center rounded-full bg-sage-dark px-5 font-semibold text-white">Abrir catálogo publicado</a>
          ) : (
            <Link href="/painel" className="inline-flex h-11 items-center rounded-full bg-gold px-5 font-semibold text-white">Ativar assinatura e liberar o link</Link>
          )}
        </div>
      </div>
      <PhoneFrame><CatalogView data={c} preview={!active} /></PhoneFrame>
    </main>
  );
}
