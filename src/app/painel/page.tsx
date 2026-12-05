import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { loadPanel } from "./data";
import { Editor } from "./editor";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };

export default async function Page() {
  const panel = await loadPanel();
  if (!panel) redirect("/entrar");
  if (!panel.catalog) redirect("/cadastro");
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-[max(5vw,16px)] py-3">
        <Brand />
        <form action="/auth/sair" method="post"><button className="rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-sand">Sair</button></form>
      </header>
      <Editor initial={panel.catalog} editable={panel.editable ?? false} />
    </div>
  );
}
