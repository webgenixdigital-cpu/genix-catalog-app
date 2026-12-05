import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function Page() {
  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Brand />
      <h1 className="mt-8 text-4xl">Entrar no painel</h1>
      <LoginForm />
      <p className="mt-4 text-center text-sm">Ainda não tem catálogo? <Link href="/cadastro" className="font-semibold text-sage-dark underline">Criar grátis</Link></p>
    </main>
  );
}
