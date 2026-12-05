"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CatalogView, PhoneFrame } from "@/components/catalog/catalog-view";
import { brl, catalogLabel, LINES, LINK_FIELDS, maxPhotos, photoUrl, trialDaysLeft, TRIAL_DAYS, VITRINE_MAX_ITEMS, type Item, type ViewMode } from "@/lib/catalog";
import { compressPhoto } from "@/lib/photo";
import { createClient } from "@/lib/supabase/client";
import type { PanelCatalog } from "./data";
import { saveCatalog } from "./actions";

type Tab = "catalogo" | "assinatura";

export function Editor({ initial, editable }: { initial: PanelCatalog; editable: boolean }) {
  const [c, setC] = useState(initial);
  const [tab, setTab] = useState<Tab>("catalogo");
  const [dirty, setDirty] = useState(false);
  const [saving, start] = useTransition();
  const [uploading, setUploading] = useState(0);
  const supabase = useMemo(() => createClient(), []);
  const line = LINES[c.line];
  const realty = c.line === "pro" && c.profile === "corretor";
  const maxP = maxPhotos(c.line, c.profile);
  const active = c.subscription === "active";
  const days = trialDaysLeft(c.trial_ends_at);

  const set = (patch: Partial<PanelCatalog>) => { setC((x) => ({ ...x, ...patch })); setDirty(true); };
  const setItem = (i: number, patch: Partial<Item>) => set({ items: c.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });

  async function upload(file: File, maxSide: number) {
    setUploading((n) => n + 1);
    try {
      const { blob, ext } = await compressPhoto(file, maxSide);
      const path = `${c.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("catalog-photos").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw new Error("Não foi possível enviar a foto.");
      return path;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao enviar a foto.");
      return null;
    } finally {
      setUploading((n) => n - 1);
    }
  }
  const removeFile = (path: string | null) => { if (path) void supabase.storage.from("catalog-photos").remove([path]); };

  async function addItemPhotos(i: number, files: FileList | null) {
    if (!files) return;
    const room = maxP - c.items[i].photos.length;
    for (const f of Array.from(files).slice(0, room)) {
      const p = await upload(f, 1200);
      if (p) setC((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, photos: [...it.photos, p].slice(0, maxP) } : it)) }));
    }
    setDirty(true);
  }

  function save() {
    start(async () => {
      const r = await saveCatalog({
        id: c.id, profile: c.profile, name: c.name, tagline: c.tagline, color: c.color, cover_path: c.cover_path,
        avatar_path: c.avatar_path, links: c.links, creci: c.creci, view_mode: c.view_mode, items: c.items,
      });
      if (!r.ok) { toast.error(r.error); return; }
      setC((x) => ({ ...x, items: r.items }));
      setDirty(false);
      toast.success("Alterações salvas.");
    });
  }

  const kind = realty ? "Imóveis" : c.line === "vitrine" || c.line === "atacado" ? "Produtos" : "Serviços";

  return (
    <main className="mx-auto max-w-[1240px] px-[max(5vw,16px)] py-6">
      {active ? (
        <Bar tone="live"><strong>Assinatura ativa{c.plan_period ? ` · ${c.plan_period}` : ""}</strong><span>Link no ar: {catalogLabel(c.slug)}</span></Bar>
      ) : editable ? (
        <Bar tone="trial">
          <strong>Dia {TRIAL_DAYS - days + 1} de {TRIAL_DAYS} do acesso grátis</strong>
          <div className="h-2 min-w-[140px] flex-1 overflow-hidden rounded-full bg-border"><i className="block h-full bg-sage-dark" style={{ width: `${((TRIAL_DAYS - days + 1) / TRIAL_DAYS) * 100}%` }} /></div>
          <span>Faltam {days} dia{days > 1 ? "s" : ""}</span>
          <Button className="rounded-full bg-gold hover:bg-gold/90" onClick={() => setTab("assinatura")}>Assinar agora</Button>
        </Bar>
      ) : (
        <Bar tone="lock">
          <strong>Seus 7 dias grátis terminaram.</strong>
          <span>O painel volta a abrir assim que a assinatura for paga. Seus dados estão guardados.</span>
          <Button className="rounded-full bg-gold hover:bg-gold/90" onClick={() => setTab("assinatura")}>Pagar e liberar acesso</Button>
        </Bar>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl">{c.name}</h1>
          <p className="text-sm text-muted-foreground">{line.name} · {catalogLabel(c.slug)}</p>
          <div className="my-5 flex gap-1 border-b border-border" role="tablist">
            {([["catalogo", "Catálogo"], ["assinatura", "Assinatura e domínio"]] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`min-h-11 border-b-[3px] px-4 font-semibold ${tab === k ? "border-sage-dark" : "border-transparent text-muted-foreground"}`}>{l}</button>
            ))}
          </div>

          {tab === "catalogo" ? (
            <fieldset disabled={!editable} className="space-y-6 disabled:opacity-60">
              {c.line === "pro" ? (
                <div>
                  <Label htmlFor="profile">Perfil profissional</Label>
                  <select id="profile" value={c.profile} onChange={(e) => set({ profile: e.target.value as PanelCatalog["profile"] })}
                    className="mt-1 h-11 w-full rounded-md border border-input bg-card px-3 text-base">
                    <option value="servicos">Prestador de serviços ou profissional liberal</option>
                    <option value="corretor">Corretor de imóveis</option>
                  </select>
                </div>
              ) : null}

              <section className="space-y-4">
                <h2 className="text-xl">Cartão de visitas</h2>
                <div className="flex flex-wrap gap-4">
                  <PhotoPick label="Foto de capa" wide value={c.cover_path} onPick={async (f) => { const p = await upload(f, 1600); if (p) { removeFile(c.cover_path); set({ cover_path: p }); } }} onClear={() => { removeFile(c.cover_path); set({ cover_path: null }); }} />
                  <PhotoPick label="Foto de perfil" round value={c.avatar_path} onPick={async (f) => { const p = await upload(f, 500); if (p) { removeFile(c.avatar_path); set({ avatar_path: p }); } }} onClear={() => { removeFile(c.avatar_path); set({ avatar_path: null }); }} />
                </div>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
                  <Field id="name" label="Nome do espaço" value={c.name} onChange={(v) => set({ name: v })} />
                  <div><Label htmlFor="color">Cor principal</Label><input id="color" type="color" value={c.color} onChange={(e) => set({ color: e.target.value })} className="mt-1 h-11 w-full rounded-md border border-input bg-card p-1" /></div>
                </div>
                <Field id="tagline" label="Frase de apresentação" value={c.tagline} onChange={(v) => set({ tagline: v })} />
                {realty ? <Field id="creci" label="CRECI" value={c.creci} onChange={(v) => set({ creci: v })} /> : null}
              </section>

              <section className="space-y-3">
                <h2 className="text-xl">Botões de contato</h2>
                <p className="text-sm text-muted-foreground">Só aparecem no catálogo os botões preenchidos. Contato e Enviar aparecem sempre.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {LINK_FIELDS.map((f) => (
                    <Field key={f.key} id={`l-${f.key}`} label={f.label} placeholder={f.placeholder} value={c.links[f.key] ?? ""} onChange={(v) => set({ links: { ...c.links, [f.key]: v } })} />
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl">Como mostrar os {kind.toLowerCase()}</h2>
                <div className="inline-flex rounded-full border border-border p-1" role="group">
                  {([["lista", "Lista"], ["cards", "Cards com foto"], ["semfoto", "Cards sem foto"]] as [ViewMode, string][]).map(([v, l]) => (
                    <button key={v} type="button" onClick={() => set({ view_mode: v })}
                      className={`min-h-10 rounded-full px-4 text-sm font-semibold ${c.view_mode === v ? "bg-sage-dark text-white" : ""}`}>{l}</button>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="text-xl">{kind} <span className="rounded-full bg-sand px-2 text-sm">{c.items.length}{c.line === "vitrine" ? ` de ${VITRINE_MAX_ITEMS}` : ""}</span></h2>
                <p className="text-sm text-muted-foreground">
                  {realty ? "Comece o detalhe com Venda ou Aluguel: é isso que alimenta os filtros Comprar e Alugar. " : ""}
                  {maxP > 1 ? `Até ${maxP} fotos por imóvel.` : "Uma foto por item."}
                </p>
                {c.items.map((it, i) => (
                  <div key={it.id ?? `n${i}`} className="border-b border-border pb-3">
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.4fr)_44px]">
                      <Input aria-label="Nome" value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} className="h-11 text-base" />
                      <Input aria-label="Preço" placeholder="Preço" value={it.price} onChange={(e) => setItem(i, { price: e.target.value })} className="h-11 text-base" />
                      <Input aria-label={line.detailLabel} placeholder={realty ? "Venda · 68 m² · 1 vaga" : line.detailLabel} value={it.detail} onChange={(e) => setItem(i, { detail: e.target.value })}
                        className="col-span-2 h-11 text-base sm:col-span-1" />
                      <Button type="button" variant="outline" size="icon" aria-label="Remover item" className="row-start-1 col-start-3 sm:col-start-4 rounded-full"
                        onClick={() => { it.photos.forEach(removeFile); set({ items: c.items.filter((_, j) => j !== i) }); }}><X /></Button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {it.photos.map((p, j) => (
                        <div key={p} className="relative h-11 w-11 rounded-lg bg-cover bg-center" style={{ backgroundImage: `url('${photoUrl(p)}')` }}>
                          <button type="button" aria-label="Remover foto" onClick={() => { removeFile(p); setItem(i, { photos: it.photos.filter((_, k) => k !== j) }); }}
                            className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-xs">✕</button>
                        </div>
                      ))}
                      {it.photos.length < maxP ? (
                        <label className="grid h-11 w-11 cursor-pointer place-items-center rounded-lg border border-dashed border-input text-xl text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                          +<input type="file" accept="image/*" multiple={maxP > 1} className="sr-only" aria-label={`Incluir foto no item ${i + 1}`}
                            onChange={(e) => { void addItemPhotos(i, e.target.files); e.target.value = ""; }} />
                        </label>
                      ) : null}
                      <span className="text-sm text-muted-foreground">{it.photos.length}/{maxP} foto{maxP > 1 ? "s" : ""}</span>
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" className="rounded-full" disabled={c.line === "vitrine" && c.items.length >= VITRINE_MAX_ITEMS}
                  onClick={() => set({ items: [...c.items, { name: realty ? "Novo imóvel" : "Novo item", price: "", detail: "", photos: [] }] })}>
                  Adicionar {realty ? "imóvel" : "item"}
                </Button>
              </section>

              <div className="sticky bottom-0 -mx-2 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-2 py-3 backdrop-blur">
                <Button onClick={save} disabled={saving || uploading > 0 || !dirty} className="h-11 rounded-full px-6">{saving ? "Salvando…" : uploading ? "Enviando fotos…" : dirty ? "Salvar alterações" : "Tudo salvo"}</Button>
                <Link href="/painel/previa" className="inline-flex h-11 items-center rounded-full border border-input px-5 font-semibold">Gerar prévia</Link>
                {dirty ? <span className="text-sm text-muted-foreground">Salve antes de gerar a prévia.</span> : null}
              </div>
            </fieldset>
          ) : (
            <section className="space-y-4">
              <h2 className="text-xl">Assinatura {line.name}</h2>
              <p>{brl(line.monthly)}/mês ou {brl(line.yearly)}/ano (2 meses grátis). Sem taxa de cadastro.</p>
              {active ? (
                <p className="font-semibold text-sage-dark">Ativa{c.paid_until ? ` até ${new Date(c.paid_until).toLocaleDateString("pt-BR")}` : ""}.</p>
              ) : (
                <p className="rounded-xl bg-sand p-4 text-sm">O pagamento por Pix e cartão entra na próxima etapa da publicação. Com a assinatura ativa, o link {catalogLabel(c.slug)} e o QR Code são liberados.</p>
              )}
              <h2 className="pt-4 text-xl">Domínio próprio</h2>
              <p className="text-sm text-muted-foreground">Você pode usar o seu domínio, desde que a administração dele seja transferida para a Genix. Fale com o suporte para iniciar.</p>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6">
          <PhoneFrame><CatalogView data={c} preview={!active} /></PhoneFrame>
          <p className="mt-2 text-center text-sm text-muted-foreground">Prévia ao vivo</p>
        </aside>
      </div>
    </main>
  );
}

function Bar({ tone, children }: { tone: "trial" | "lock" | "live"; children: React.ReactNode }) {
  const cls = tone === "live" ? "bg-[#e4ece6] text-sage-dark" : tone === "lock" ? "bg-[#f6ead6] text-[#6b4a12]" : "bg-sand";
  return <div className={`mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl px-4 py-3.5 ${cls}`}>{children}</div>;
}

function Field({ id, label, value, onChange, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-1 h-11 text-base" />
    </div>
  );
}

function PhotoPick({ label, value, onPick, onClear, wide, round }: { label: string; value: string | null; onPick: (f: File) => void; onClear: () => void; wide?: boolean; round?: boolean }) {
  const url = photoUrl(value);
  return (
    <div className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <label className={`grid cursor-pointer place-items-center border border-dashed border-input bg-card bg-cover bg-center text-sm font-normal text-muted-foreground focus-within:ring-2 focus-within:ring-ring ${wide ? "h-24 w-64 max-w-full rounded-xl" : ""} ${round ? "h-24 w-24 rounded-full" : ""}`}
        style={url ? { backgroundImage: `url('${url}')`, borderStyle: "solid" } : undefined}>
        {url ? null : "+ Enviar"}
        <input type="file" accept="image/*" className="sr-only" aria-label={label} onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }} />
      </label>
      {url ? <button type="button" onClick={onClear} className="self-start rounded-full border border-border px-3 py-1 text-xs font-medium">Remover</button> : null}
    </div>
  );
}
