import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { SignupForm } from "./signup-form";
import type { Line } from "@/lib/catalog";

export const metadata: Metadata = { title: "Criar catálogo" };

export default function Page({ searchParams }: { searchParams: { linha?: string } }) {
  const initial = (["beauty", "vitrine", "atacado", "pro"].includes(searchParams.linha ?? "") ? searchParams.linha : "beauty") as Line;
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <Brand />
      <h1 className="mt-8 text-4xl">Crie seu catálogo</h1>
      <p className="mt-2 text-muted-foreground">Grátis, sem cartão. Você terá 7 dias de acesso ao painel para montar tudo e a prévia é sempre grátis.</p>
      <SignupForm initialLine={initial} />
    </main>
  );
}
