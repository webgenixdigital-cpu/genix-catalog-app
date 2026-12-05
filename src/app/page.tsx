import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// A venda acontece na landing (genixcatalog.app.br). Aqui: quem tem conta vai ao painel, quem não tem ao cadastro.
export default async function Home() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  redirect(user ? "/painel" : "/cadastro");
}
