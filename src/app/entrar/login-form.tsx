"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending} className="h-12 w-full rounded-full text-base">{pending ? "Entrando…" : "Entrar"}</Button>;
}

export function LoginForm() {
  const [state, action] = useFormState(login, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <div><Label htmlFor="email">E-mail</Label><Input id="email" name="email" type="email" required className="mt-1 h-11 text-base" /></div>
      <div><Label htmlFor="password">Senha</Label><Input id="password" name="password" type="password" required className="mt-1 h-11 text-base" /></div>
      {state.error ? <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p> : null}
      <Submit />
    </form>
  );
}
