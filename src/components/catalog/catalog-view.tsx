"use client";

import { useState } from "react";
import { LINES, linkHref, photoUrl, type CatalogData, type Item, type LinkKey } from "@/lib/catalog";

const ICONS: Record<string, string> = {
  wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
  rota: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  contato: '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>',
  enviar: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
};
const LABELS: Record<LinkKey, string> = { wa: "WhatsApp", tel: "Ligar", ig: "Instagram", rota: "Rota", mail: "E-mail", site: "Site" };
const ORDER: LinkKey[] = ["wa", "tel", "ig", "rota", "mail", "site"];

function Svg({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-white" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden
      dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  );
}

function waMessage(data: CatalogData, item?: Item) {
  const base = item
    ? data.line === "pro" && data.profile === "corretor"
      ? `Olá! Quero agendar uma visita: ${item.name} (${item.price}).`
      : `Olá! Tenho interesse em: ${item.name}${item.price ? ` (${item.price})` : ""}.`
    : `Olá! Vi seu catálogo ${data.name} e quero falar com você.`;
  return encodeURIComponent(base);
}

export function CatalogView({ data, preview = false }: { data: CatalogData; preview?: boolean }) {
  const [filter, setFilter] = useState<"todos" | "venda" | "aluguel">("todos");
  const realty = data.line === "pro" && data.profile === "corretor";
  const cover = photoUrl(data.cover_path);
  const avatar = photoUrl(data.avatar_path);
  const wa = data.links.wa?.trim() ? linkHref("wa", data.links.wa) : null;
  const items = realty && filter !== "todos" ? data.items.filter((i) => i.detail.toLowerCase().startsWith(filter)) : data.items;
  const ctaText = realty ? "Falar com o corretor" : data.line === "beauty" && data.agenda_linked ? "Ver horários e agendar" : LINES[data.line].cta;
  const itemHref = (it?: Item) => (wa ? `${wa}?text=${waMessage(data, it)}` : undefined);
  const ph = (it: Item) =>
    it.photos.length ? { backgroundImage: `url('${photoUrl(it.photos[0])}')` } : { background: `linear-gradient(135deg, ${data.color}88, ${data.color})` };

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: data.name, url: location.href });
      else await navigator.clipboard.writeText(location.href);
    } catch { /* cancelado */ }
  };

  return (
    <div className="relative min-h-full bg-ivory text-espresso text-sm">
      <header className="px-4 pb-4 pt-8 text-center text-white"
        style={cover ? { background: `linear-gradient(rgba(20,20,18,.35),rgba(20,20,18,.6)), url('${cover}') center/cover` } : { background: data.color }}>
        <div className="mx-auto mb-2 grid h-16 w-16 place-items-center rounded-full border-2 border-white bg-white/20 bg-cover bg-center font-heading text-2xl"
          style={avatar ? { backgroundImage: `url('${avatar}')` } : undefined}>
          {avatar ? null : data.name.trim().slice(0, 1).toUpperCase()}
        </div>
        <h1 className="font-heading text-xl">{data.name}</h1>
        {data.tagline ? <p className="text-[13px] opacity-90">{data.tagline}</p> : null}
        {realty && data.creci ? <span className="mt-1.5 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-espresso">{data.creci}</span> : null}
        <nav className="no-scrollbar -mx-4 mt-3.5 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Contato">
          {ORDER.filter((k) => data.links[k]?.trim()).map((k, i) => (
            <a key={k} href={preview ? undefined : linkHref(k, data.links[k]!)} target="_blank" rel="noopener noreferrer"
              className={`flex w-14 flex-none snap-start flex-col items-center gap-1 whitespace-nowrap text-[10.5px] ${i === 0 ? "ml-auto" : ""}`}>
              <span className="grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-white/15"><Svg name={k} /></span>
              {LABELS[k]}
            </a>
          ))}
          <a href={preview ? undefined : `/api/vcard/${data.slug}`} className="flex w-14 flex-none snap-start flex-col items-center gap-1 whitespace-nowrap text-[10.5px]">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-white/15"><Svg name="contato" /></span>Contato
          </a>
          <button type="button" onClick={preview ? undefined : share} className="mr-auto flex w-14 flex-none snap-start flex-col items-center gap-1 whitespace-nowrap text-[10.5px]">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/40 bg-white/15"><Svg name="enviar" /></span>Enviar
          </button>
        </nav>
      </header>

      {data.line === "beauty" ? <p className="px-4 pt-3 text-[13px] font-bold text-muted-foreground">Serviços · {data.agenda_linked ? "horários livres pelo Genix Agenda" : "agende pelo WhatsApp"}</p> : null}
      {data.line === "atacado" ? <p className="px-4 pt-3 text-[13px] font-bold text-muted-foreground">Tabela atacado</p> : null}
      {realty ? (
        <div className="flex gap-1.5 px-4 pt-3">
          {([["todos", "Todos"], ["venda", "Comprar"], ["aluguel", "Alugar"]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setFilter(v)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === v ? "border-sage-dark bg-sage-dark text-white" : "border-sand-2"}`}>{l}</button>
          ))}
        </div>
      ) : null}

      {data.view_mode === "lista" ? (
        <ul>
          {items.map((it, i) => (
            <li key={it.id ?? i} className="flex items-center gap-2.5 border-b border-sand-2 px-4 py-3">
              {it.photos.length ? <div className="h-12 w-12 flex-none rounded-lg bg-cover bg-center" style={ph(it)} /> : null}
              <div className="flex-1">
                {it.name}
                {it.detail ? <span className="block text-xs text-muted-foreground">{it.detail}</span> : null}
                {realty ? <a href={itemHref(it)} className="block text-xs font-semibold text-sage-dark">Agendar visita</a> : null}
              </div>
              <div className="whitespace-nowrap text-right font-bold">{it.price}</div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid grid-cols-2 gap-2 p-3">
          {items.map((it, i) => (
            <div key={it.id ?? i} className="flex flex-col gap-0.5 rounded-xl border border-sand-2 bg-white p-2 text-[13px]">
              {data.view_mode === "cards" ? (
                it.photos.length > 1 ? (
                  <div className="relative mb-1.5">
                    <div className="no-scrollbar flex h-24 snap-x snap-mandatory overflow-x-auto rounded-lg">
                      {it.photos.map((p) => <div key={p} className="h-full w-full flex-none snap-start bg-cover bg-center" style={{ backgroundImage: `url('${photoUrl(p)}')` }} />)}
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/60 px-2 text-[11px] text-white">{it.photos.length} fotos</span>
                  </div>
                ) : (
                  <div className="mb-1.5 grid h-24 place-items-center rounded-lg bg-cover bg-center font-heading text-2xl text-white" style={ph(it)}>
                    {it.photos.length ? null : it.name.slice(0, 1)}
                  </div>
                )
              ) : null}
              <b className="font-semibold">{it.name}</b>
              {it.detail ? <span className="text-xs text-muted-foreground">{it.detail}</span> : null}
              <span className="mt-auto font-bold">{it.price}</span>
              {realty ? <a href={itemHref(it)} className="mt-1.5 rounded-full border border-sage-dark py-1 text-center text-xs font-semibold text-sage-dark">Agendar visita</a> : null}
            </div>
          ))}
        </div>
      )}
      {!items.length ? <p className="p-4 text-muted-foreground">{realty ? "Nenhum imóvel nesta categoria agora." : "Nenhum item cadastrado ainda."}</p> : null}

      <a href={itemHref()} className="mx-4 mb-5 mt-3.5 block rounded-full bg-whatsapp py-3 text-center font-semibold text-white">{ctaText}</a>
      {realty ? <a href={wa ? `${wa}?text=${encodeURIComponent("Olá! Quero vender ou alugar meu imóvel.")}` : undefined}
        className="mx-4 -mt-2 mb-5 block rounded-full border border-gold py-3 text-center font-semibold text-[#7a5f2e]">Quero vender ou alugar meu imóvel</a> : null}

      {preview ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden>
          <span className="-rotate-[30deg] whitespace-nowrap font-heading text-5xl font-bold text-sage-dark/15">PRÉVIA</span>
          <span className="absolute left-1/2 top-2.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-white">Prévia · não compartilhável</span>
        </div>
      ) : null}
    </div>
  );
}

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto h-[600px] w-[300px] max-w-full overflow-hidden rounded-[40px] border-[10px] border-[#10131f] bg-[#10131f] shadow-xl">
      <div className="absolute inset-0 overflow-y-auto overflow-x-hidden rounded-[30px]">{children}</div>
    </div>
  );
}
