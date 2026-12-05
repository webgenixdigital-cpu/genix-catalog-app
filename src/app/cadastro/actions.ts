"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isValidSlug, LINES, slugify, type Line } from "@/lib/catalog";

export type SignupState = { error?: string };

export async function signup(_: SignupState, form: FormData): Promise<SignupState> {
  const line = String(form.get("line") ?? "") as Line;
  const name = String(form.get("name") ?? "").trim();
  const slug = slugify(String(form.get("slug") ?? "") || name);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const wa = String(form.get("wa") ?? "").trim();

  if (!(line in LINES)) return { error: "Escolha a linha do seu negócio." };
  if (name.length < 2) return { error: "Digite o nome do seu espaço." };
  if (!isValidSlug(slug)) return { error: "Esse endereço não pode ser usado. Tente outro nome." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };

  const supabase = createClient();
  const { data: taken } = await supabase.rpc("slug_taken", { p_slug: slug });
  if (taken) return { error: `O endereço ${slug}.genixcatalog.app.br já está em uso. Tente outro.` };

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error || !data.user) return { error: error?.message === "User already registered" ? "Esse e-mail já tem conta. Entre pela tela de login." : "Não foi possível criar a conta agora. Tente de novo." };
  if (!data.session) return { error: "Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre." };

  const { error: e2 } = await supabase.from("catalogs").insert({
    owner_id: data.user.id,
    line,
    slug,
    name,
    view_mode: LINES[line].defaultView,
    links: wa ? { wa } : {},
  });
  if (e2) return { error: "A conta foi criada, mas o catálogo não. Entre e tente de novo." };

  redirect("/painel");
}
