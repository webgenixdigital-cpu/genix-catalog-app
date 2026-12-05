"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { catalogLabel, LINE_ORDER, LINES, slugify, type Line } from "@/lib/catalog";
import { signup, type SignupState } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending} className="h-12 w-full rounded-full bg-gold text-base hover:bg-gold/90">{pending ? "Criando…" : "Criar conta e abrir o painel"}</Button>;
}

export function SignupForm({ initialLine }: { initialLine: Line }) {
  const [state, action] = useFormState<SignupState, FormData>(signup, {});
  const [line, setLine] = useState<Line>(initialLine);
  const [name, setName] = useState("");
  const slug = slugify(name) || "seuespaco";

  return (
    <form action={action} className="mt-6 space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Linha do seu negócio</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {LINE_ORDER.map((k) => (
            <label key={k} className={`cursor-pointer rounded-xl border p-3 ${line === k ? "border-2 border-sage-dark bg-sand" : "border-border bg-card"}`}>
              <input type="radio" name="line" value={k} checked={line === k} onChange={() => setLine(k)} className="sr-only" />
              <span className="block font-semibold">{LINES[k].name}</span>
              <span className="block text-sm text-muted-foreground">{LINES[k].who}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Label htmlFor="name">Nome do seu espaço</Label>
        <Input id="name" name="name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-11 text-base" />
        <input type="hidden" name="slug" value={slug} />
        <p className="mt-2 text-sm">Seu link será <span className="rounded-full bg-sand px-2.5 py-0.5 font-semibold text-sage-dark">{catalogLabel(slug)}</span></p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="wa">WhatsApp</Label><Input id="wa" name="wa" inputMode="tel" placeholder="(35) 99999-0000" className="mt-1 h-11 text-base" /></div>
        <div><Label htmlFor="email">E-mail</Label><Input id="email" name="email" type="email" required className="mt-1 h-11 text-base" /></div>
      </div>
      <div><Label htmlFor="password">Senha</Label><Input id="password" name="password" type="password" minLength={8} required className="mt-1 h-11 text-base" /></div>
      {state.error ? <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p> : null}
      <Submit />
      <p className="text-center text-sm">Já tem conta? <Link href="/entrar" className="font-semibold text-sage-dark underline">Entrar</Link></p>
    </form>
  );
}
