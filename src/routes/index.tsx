import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Minus, Plus, RotateCcw, Square, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { haptic, type DecodedDish, type Segment } from "@/nomayd/data";
import { MENUS, VOICE, composeFor, type Lang, type MenuDef } from "@/nomayd/menus";
import { feel } from "@/nomayd/sound";
import { MuteToggle } from "@/nomayd/MuteToggle";
import { Onboarding } from "@/nomayd/Onboarding";
import { Journal, type MenuMeta } from "@/nomayd/Journal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nomayd — your dining journal for foreign menus" },
      { name: "description", content: "Translate any menu in place, tap the dishes you want, and let your phone order politely in the local language." },
      { property: "og:title", content: "Nomayd — your dining journal for foreign menus" },
      { property: "og:description", content: "Before and after menu translation, tap-to-pick dishes, and spoken ordering." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: App,
});

type Screen = "boot" | "onboarding" | "home" | "menu" | "order" | "speak";
type Cart = Record<string, number>;
const spring = { type: "spring", stiffness: 420, damping: 32 } as const;
const K_ONB = "nomayd-onboarded", K_META = "nomayd-journal", K_HIDE = "nomayd-hidden";

function readJSON<T>(k: string, fallback: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}

function App() {
  const [screen, setScreen] = useState<Screen>("boot");
  const [menuId, setMenuId] = useState("tokyo");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [carts, setCarts] = useState<Record<string, Cart>>({});
  const [sheet, setSheet] = useState<DecodedDish[] | null>(null);
  const [picker, setPicker] = useState(false);
  const [meta, setMeta] = useState<Record<string, MenuMeta>>({});
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    setMeta(readJSON(K_META, {}));
    setHidden(readJSON(K_HIDE, []));
    setScreen(localStorage.getItem(K_ONB) ? "home" : "onboarding");
  }, []);
  const saveMeta = (id: string, patch: MenuMeta) => setMeta((m) => { const n = { ...m, [id]: { ...m[id], ...patch } }; localStorage.setItem(K_META, JSON.stringify(n)); return n; });
  const saveHidden = (h: string[]) => { setHidden(h); localStorage.setItem(K_HIDE, JSON.stringify(h)); };

  const menu = MENUS.find((m) => m.id === menuId) ?? MENUS[0]!;
  const cart = carts[menu.id] ?? {};
  const byId = useMemo(() => Object.fromEntries(menu.dishes.map((d) => [d.id, d])), [menu]);
  const cartItems = Object.entries(cart).filter(([id, q]) => q > 0 && byId[id]).map(([id, qty]) => ({ dish: byId[id]!, qty }));
  const cartCount = cartItems.reduce((a, b) => a + b.qty, 0);
  const setCart = (f: (c: Cart) => Cart) => setCarts((all) => ({ ...all, [menu.id]: f(all[menu.id] ?? {}) }));
  const setQty = (id: string, q: number) => { setCart((c) => ({ ...c, [id]: Math.max(0, q) })); };

  const addSelection = () => {
    const picked = selected.map((id) => byId[id]).filter((d): d is DecodedDish => !!d);
    setCart((c) => { const n = { ...c }; picked.forEach((d) => { n[d.id] = (n[d.id] ?? 0) + 1; }); return n; });
    setSelected([]);
    return picked;
  };
  const onFabTap = () => {
    if (selected.length === 0 && cartItems.length === 0) { haptic([20, 40, 20]); return; }
    feel.select();
    setSheet(addSelection());
  };
  const speakNow = () => { saveMeta(menu.id, { lastOrder: cartCount || selected.length }); setScreen("speak"); };
  const onFabHold = () => { feel.done(); addSelection(); setSheet(null); speakNow(); };
  const finishOnboarding = () => { localStorage.setItem(K_ONB, "1"); setScreen("home"); };

  return (
    <div className="mx-auto flex h-dvh max-w-[440px] flex-col overflow-hidden bg-background">
      <MuteToggle />
      <AnimatePresence mode="wait" initial={false}>
        {screen === "onboarding" && <Slide key="onb"><Onboarding onFinish={finishOnboarding} /></Slide>}
        {screen === "home" && (
          <Slide key="home">
            <Journal
              menus={MENUS.filter((m) => !hidden.includes(m.id))}
              meta={meta}
              hidden={hidden.length}
              onOpen={(m) => { feel.page(); setMenuId(m.id); setPage(0); setSelected([]); saveMeta(m.id, { opened: Date.now() }); setScreen("menu"); }}
              onDelete={(id) => saveHidden([...hidden, id])}
              onRestore={() => saveHidden([])}
              onReplay={() => setScreen("onboarding")}
            />
          </Slide>
        )}
        {screen === "menu" && (
          <Slide key={`menu-${menu.id}`}>
            <MenuScreen
              menu={menu}
              page={page}
              setPage={(n) => { feel.page(); setPage(n); }}
              selected={selected}
              cartCount={cartCount}
              toggle={(id) => { const on = selected.includes(id); (on ? feel.deselect : feel.select)(); setSelected((s) => (on ? s.filter((x) => x !== id) : [...s, id])); }}
              onBack={() => setScreen("home")}
              onTap={onFabTap}
              onHold={onFabHold}
            />
          </Slide>
        )}
        {screen === "order" && (
          <Slide key="order">
            <OrderScreen items={cartItems} setQty={setQty} onBack={() => setScreen("menu")} onMore={() => { feel.tap(); setPicker(true); }} onSpeak={() => { feel.done(); speakNow(); }} />
          </Slide>
        )}
        {screen === "speak" && (
          <Slide key="speak">
            <SpeakScreen segments={composeFor(menu.lang, cartItems)} lang={menu.lang} onClose={() => setScreen("order")} />
          </Slide>
        )}
      </AnimatePresence>

      <AddedSheet
        dishes={sheet}
        total={cartCount}
        onClose={() => setSheet(null)}
        onMore={() => { setSheet(null); feel.tap(); setPicker(true); }}
        onDone={() => { setSheet(null); feel.done(); setScreen("order"); }}
      />
      <PickerSheet open={picker} menu={menu} cart={cart} setQty={setQty} onClose={() => setPicker(false)}
        onDone={() => { setPicker(false); feel.done(); setScreen("order"); }} />
    </div>
  );
}

function Slide({ children }: { children: React.ReactNode }) {
  return (
    <motion.div className="flex min-h-0 flex-1 flex-col" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}

/* ---------------- Menu ---------------- */
function MenuScreen(p: { menu: MenuDef; page: number; setPage: (n: number) => void; selected: string[]; cartCount: number; toggle: (id: string) => void; onBack: () => void; onTap: () => void; onHold: () => void }) {
  const [after, setAfter] = useState(true);
  const { menu } = p;
  const pg = menu.pages[p.page] ?? menu.pages[0]!;
  const dishes = menu.dishes.filter((d) => d.page === p.page);
  const cropH = pg.y1 - pg.y0;
  const multi = menu.pages.length > 1;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 pb-2 pr-14 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <IconBtn onClick={p.onBack} label="Back to journal"><ArrowLeft className="h-5 w-5" /></IconBtn>
        <div className="min-w-0">
          <p className="truncate font-display text-xl leading-tight">{menu.name}</p>
          <p className="truncate text-xs text-muted-foreground">{pg.label}{multi ? ` · page ${p.page + 1} of ${menu.pages.length}` : ""}</p>
        </div>
      </header>
      <div className="px-4 pb-3">
        <div role="group" aria-label="Before and after" className="relative grid grid-cols-2 rounded-full border border-border bg-secondary p-1 text-sm font-semibold">
          {([false, true] as const).map((v) => (
            <button key={String(v)} aria-pressed={after === v} onClick={() => { if (after !== v) { feel.toggle(); setAfter(v); } }} className="relative rounded-full py-2">
              {after === v && <motion.span layoutId="ba" className="absolute inset-0 rounded-full bg-primary shadow-sm" transition={spring} />}
              <span className={`relative ${after === v ? "text-primary-foreground" : "text-muted-foreground"}`}>{v ? "After · English" : "Before · Original"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-36">
        <motion.div
          key={`p${p.page}`}
          initial={{ opacity: 0, rotateY: 8 }} animate={{ opacity: 1, rotateY: 0 }} transition={{ duration: 0.4 }}
          drag={multi ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
          onDragEnd={(_, i) => { if (i.offset.x < -70 && p.page < menu.pages.length - 1) p.setPage(p.page + 1); else if (i.offset.x > 70 && p.page > 0) p.setPage(p.page - 1); }}
          className={`ident-${menu.identity} relative overflow-hidden rounded-3xl border border-border shadow-soft`}
          style={{ aspectRatio: `${menu.w} / ${cropH}`, containerType: "inline-size" }}
        >
          <img src={menu.image} alt={`${menu.name} menu, ${pg.label}`} className="pointer-events-none absolute left-0 w-full max-w-none select-none" style={{ top: `${(-pg.y0 / cropH) * 100}%` }} draggable={false} />
          <AnimatePresence>
            {after && dishes.map((d, i) => <OverlayPill key={d.id} menu={menu} dish={d} y0={pg.y0} cropH={cropH} index={i} on={p.selected.includes(d.id)} onClick={() => p.toggle(d.id)} />)}
          </AnimatePresence>
        </motion.div>
        {multi && (
          <div className="mt-3 flex items-center justify-center gap-2">
            {menu.pages.map((_, i) => (
              <button key={i} aria-label={`Page ${i + 1}`} onClick={() => { if (i !== p.page) p.setPage(i); }} className={`h-1.5 rounded-full transition-all ${i === p.page ? "w-6 bg-primary" : "w-1.5 bg-border"}`} />
            ))}
          </div>
        )}
        <Picks dishes={p.selected.map((id) => menu.dishes.find((d) => d.id === id)).filter((d): d is DecodedDish => !!d)} />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {!after ? "Switch to After to tap dishes." : p.selected.length ? `${p.selected.length} selected · tap the button to add` : multi ? "Tap each dish you want. Swipe the menu to turn the page." : "Tap each dish you want. Hold the button to order instantly."}
        </p>
      </div>

      <BottomBar count={p.selected.length} cartCount={p.cartCount} onTap={p.onTap} onHold={p.onHold} />
    </div>
  );
}

function OverlayPill({ menu, dish, y0, cropH, on, onClick, index }: { menu: MenuDef; dish: DecodedDish; y0: number; cropH: number; on: boolean; onClick: () => void; index: number }) {
  const { x, y, w, h } = dish.box;
  const name = menu.overlay === "local" ? dish.localName : dish.englishName;
  // Tokyo boxes are irregular, so text wraps to fit; the others read as one even line like the print.
  const wrap = menu.identity === "tokyo";
  const lines = wrap && name.length > 14 && w / h < 5.5 ? (w / h < 1.8 ? 3 : 2) : 1;
  const perLine = Math.ceil(name.length / lines);
  const cw = menu.identity === "tapas" ? 0.62 : 0.52;
  const fs = wrap ? Math.min((h / lines) * 0.78, w / (perLine * cw)) : Math.min(h * 0.62, (w * 1.6) / (name.length * cw));
  return (
    <motion.button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      aria-pressed={on}
      aria-label={`${dish.englishName}, ${dish.priceText}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: on ? 1.05 : 1, y: on ? -2 : 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{ ...spring, delay: index * 0.02 }}
      className={`overlay-pill absolute flex items-center px-[0.2em] ${wrap ? "justify-center text-center" : "justify-start text-left"} leading-[1.05] tracking-tight transition-colors ${on ? "shadow-soft ring-2 ring-card" : "shadow-sm"}`}
      style={{ left: `${(x / menu.w) * 100}%`, top: `${((y - y0) / cropH) * 100}%`, ...(wrap ? { width: `${(w / menu.w) * 100}%` } : { minWidth: `${(w / menu.w) * 100}%`, whiteSpace: "nowrap" }), height: `${(h / cropH) * 100}%`, fontSize: `${(fs / menu.w) * 100}cqw` }}
    >
      {name}
      <AnimatePresence>
        {on && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring} className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-card text-primary shadow">
            <Check className="h-3 w-3" strokeWidth={3.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function BottomBar({ count, cartCount, onTap, onHold }: { count: number; cartCount: number; onTap: () => void; onHold: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const HOLD = 1500;
  const canHold = count + cartCount > 0;

  const down = () => {
    held.current = false;
    if (!canHold) return;
    setHolding(true);
    haptic(6);
    timer.current = window.setTimeout(() => { held.current = true; setHolding(false); onHold(); }, HOLD);
  };
  const up = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setHolding(false);
    if (!held.current) onTap();
    held.current = true;
  };
  const cancel = () => { if (timer.current) window.clearTimeout(timer.current); setHolding(false); held.current = true; };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[440px] px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
      <div className="pointer-events-auto relative flex h-[72px] items-center justify-between rounded-full bg-card/85 px-5 shadow-soft backdrop-blur-xl">
        <div className="w-20 text-xs font-semibold text-muted-foreground">
          {cartCount > 0 ? <span className="text-foreground">{cartCount} in order</span> : "Nothing yet"}
        </div>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[62%]">
          <motion.button
            aria-label="Add selected dishes, hold to order now"
            onPointerDown={down}
            onPointerUp={up}
            onPointerLeave={cancel}
            onContextMenu={(e) => e.preventDefault()}
            whileTap={{ scale: 0.92 }}
            className={`relative grid h-[76px] w-[76px] select-none place-items-center rounded-full ring-[6px] ring-background transition-colors ${canHold ? "bg-primary text-primary-foreground shadow-soft" : "bg-secondary text-muted-foreground"}`}
          >
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 76 76">
              <motion.circle cx="38" cy="38" r="34" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" pathLength={1}
                initial={false} animate={{ pathLength: holding ? 1 : 0, opacity: holding ? 1 : 0 }} transition={{ duration: holding ? HOLD / 1000 : 0.15, ease: "linear" }} />
            </svg>
            <AnimatePresence mode="popLayout">
              {count > 0 ? (
                <motion.span key={count} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="text-2xl font-extrabold">{count}</motion.span>
              ) : (
                <motion.span key="ic" initial={{ scale: 0.6 }} animate={{ scale: 1 }}>{cartCount > 0 ? <Check className="h-7 w-7" /> : <Plus className="h-7 w-7" />}</motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
        <div className="w-20 text-right text-xs font-semibold text-muted-foreground">{holding ? <span className="text-primary">Keep holding…</span> : "Hold to speak"}</div>
      </div>
    </div>
  );
}

/* ---------------- Sheets ---------------- */
function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-foreground/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] max-w-[440px] flex-col rounded-t-[1.75rem] bg-card px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-3" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={spring}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, i) => { if (i.offset.y > 90) onClose(); }}>
            <div className="mx-auto mb-5 h-1.5 w-10 shrink-0 rounded-full bg-border" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function AddedSheet({ dishes, total, onClose, onMore, onDone }: { dishes: DecodedDish[] | null; total: number; onClose: () => void; onMore: () => void; onDone: () => void }) {
  return (
    <Sheet open={!!dishes} onClose={onClose}>
      <p className="text-sm font-semibold text-accent-foreground">{dishes?.length ? `Added ${dishes.length}` : "Your order"} · {total} item{total === 1 ? "" : "s"} total</p>
      <h2 className="mt-1 font-display text-3xl">Anything else?</h2>
      {!!dishes?.length && (
        <ul className="mt-4 flex flex-col gap-2 overflow-y-auto">
          {dishes.map((d, i) => (
            <motion.li key={d.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.05 }} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3">
              <div className="min-w-0 flex-1">
                <p dir="auto" className="font-jp text-lg font-bold">{d.localName}</p>
                <p className="truncate text-xs text-muted-foreground">{d.englishName}</p>
              </div>
              <Check className="h-4 w-4 shrink-0 text-accent-foreground" />
            </motion.li>
          ))}
        </ul>
      )}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button onClick={onMore} className="rounded-2xl border border-accent bg-secondary py-4 font-semibold text-secondary-foreground active:scale-[0.97] transition">Add more items</button>
        <button onClick={onDone} disabled={total === 0} className="rounded-2xl bg-primary py-4 font-semibold text-primary-foreground shadow-soft active:scale-[0.97] transition disabled:opacity-40">That's all</button>
      </div>
    </Sheet>
  );
}

/** Every dish on the current menu with + / − steppers. */
function PickerSheet({ open, menu, cart, setQty, onClose, onDone }: { open: boolean; menu: MenuDef; cart: Cart; setQty: (id: string, q: number) => void; onClose: () => void; onDone: () => void }) {
  const total = Object.values(cart).reduce((a, b) => a + b, 0);
  return (
    <Sheet open={open} onClose={onClose}>
      <p className="text-sm font-semibold text-accent-foreground">{menu.name} · {total} item{total === 1 ? "" : "s"}</p>
      <h2 className="mt-1 font-display text-3xl">Add or remove dishes</h2>
      <ul className="-mx-2 mt-4 min-h-0 flex-1 overflow-y-auto px-2" onPointerDownCapture={(e) => e.stopPropagation()}>
        {menu.pages.map((pg, pi) => (
          <li key={pi}>
            <p className="mb-1 mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{pg.label}</p>
            <ul>
              {menu.dishes.filter((d) => d.page === pi).map((d) => (
                <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg leading-tight">{d.englishName}</p>
                    <p className="truncate text-xs text-muted-foreground">{d.localName} · {d.priceText}</p>
                  </div>
                  <Stepper qty={cart[d.id] ?? 0} onChange={(q) => setQty(d.id, q)} label={d.englishName} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <button onClick={onDone} disabled={total === 0} className="mt-4 shrink-0 rounded-2xl bg-primary py-4 font-semibold text-primary-foreground shadow-soft active:scale-[0.98] transition disabled:opacity-40">Review order</button>
    </Sheet>
  );
}

function Stepper({ qty, onChange, label }: { qty: number; onChange: (q: number) => void; label: string }) {
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full bg-muted p-1">
      <button aria-label={`Less ${label}`} disabled={qty === 0} onClick={() => { feel.deselect(); onChange(qty - 1); }} className="grid h-8 w-8 place-items-center rounded-full bg-card disabled:opacity-40">{qty === 1 ? <X className="h-4 w-4" /> : <Minus className="h-4 w-4" />}</button>
      <span className="w-6 text-center font-semibold tabular-nums">{qty}</span>
      <button aria-label={`More ${label}`} onClick={() => { feel.select(); onChange(qty + 1); }} className="grid h-8 w-8 place-items-center rounded-full bg-card"><Plus className="h-4 w-4" /></button>
    </div>
  );
}

/* ---------------- Order list ---------------- */
function OrderScreen({ items, setQty, onBack, onMore, onSpeak }: { items: { dish: DecodedDish; qty: number }[]; setQty: (id: string, q: number) => void; onBack: () => void; onMore: () => void; onSpeak: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 px-4 pb-2 pr-14 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <IconBtn onClick={onBack} label="Back to menu"><ArrowLeft className="h-5 w-5" /></IconBtn>
      </header>
      <div className="px-6 pt-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent-foreground/80">L'addition</p>
        <h1 className="font-display text-[2.4rem] leading-tight">Your order</h1>
      </div>
      <ul className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <AnimatePresence initial={false}>
          {items.map(({ dish, qty }) => (
            <motion.li key={dish.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl border border-border bg-card p-4">
              <div className="min-w-0">
                <p dir="auto" className="font-jp text-2xl font-bold leading-tight">{dish.localName}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{dish.romanized === dish.localName ? dish.englishName : `${dish.romanized} · ${dish.englishName}`}</p>
              </div>
              <Stepper qty={qty} onChange={(q) => setQty(dish.id, q)} label={dish.englishName} />
            </motion.li>
          ))}
        </AnimatePresence>
        {items.length === 0 && <p className="py-16 text-center text-muted-foreground">No dishes yet — add a few.</p>}
        <button onClick={onMore} className="mt-2 flex w-full items-center justify-center gap-2 rounded-3xl border border-dashed border-accent py-4 font-semibold"><Plus className="h-4 w-4" />Add more items</button>
      </ul>
      <div className="px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-2">
        <button onClick={onSpeak} disabled={!items.length} className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-soft transition active:scale-[0.98] disabled:opacity-40">
          <Volume2 className="h-6 w-6" /> Speak my order
        </button>
      </div>
    </div>
  );
}

/* ---------------- Speak ---------------- */
function SpeakScreen({ segments, lang, onClose }: { segments: Segment[]; lang: Lang; onClose: () => void }) {
  const [active, setActive] = useState(-1);
  const [run, setRun] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const playing = active >= 0 && active < segments.length;

  useEffect(() => {
    let cancelled = false;
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const voice = synth?.getVoices().find((v) => v.lang.startsWith(lang));
    const say = (i: number) => {
      if (cancelled) return;
      if (i >= segments.length) { setActive(segments.length); feel.done(); return; }
      setActive(i);
      haptic(8);
      const next = () => window.setTimeout(() => say(i + 1), 180);
      if (synth && voice) {
        const u = new SpeechSynthesisUtterance(segments[i]!.local);
        u.lang = VOICE[lang]; u.voice = voice; u.rate = 0.9;
        u.onend = () => next();
        u.onerror = () => next();
        synth.speak(u);
      } else {
        window.setTimeout(next, 900 + segments[i]!.local.length * 120);
      }
    };
    synth?.cancel();
    haptic([20, 30, 20]);
    const t = window.setTimeout(() => say(0), 350);
    return () => { cancelled = true; window.clearTimeout(t); synth?.cancel(); };
  }, [run, segments, lang]);

  useEffect(() => {
    setElapsed(0);
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [run]);

  const cur = segments[Math.min(Math.max(active, 0), segments.length - 1)]!;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="rounded-b-[2.5rem] bg-primary px-6 pb-8 pt-[max(env(safe-area-inset-top),1rem)] text-primary-foreground">
        <div className="flex items-center justify-between">
          <button onClick={onClose} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-primary-foreground/15"><ArrowLeft className="h-5 w-5" /></button>
          <div className="flex gap-1.5">
            {segments.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-primary-foreground" : i < active ? "w-1.5 bg-primary-foreground/80" : "w-1.5 bg-primary-foreground/35"}`} />)}
          </div>
          <span className="w-10" />
        </div>
        <p className="mt-6 text-sm opacity-80">{playing ? "Speaking to your waiter" : "Finished — show this screen if needed"}</p>
        <p className="mt-1 text-[15px] font-semibold">{cur.english}</p>
        <Wave className="mt-6 h-20" live={playing} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6">
        <p dir="auto" className="font-jp text-[1.7rem] font-bold leading-[1.6]">
          {segments.map((s, i) => (
            <motion.span key={i} animate={{ opacity: i <= active ? 1 : 0.28 }} className={`rounded-lg px-0.5 transition-colors ${i === active ? "bg-accent text-primary-deep" : ""}`}>{s.local}</motion.span>
          ))}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{segments.map((s) => s.romanized).join(" ")}</p>
      </div>

      <div className="flex items-center justify-between px-10 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-4">
        <span className="w-12 font-display text-xl tabular-nums text-muted-foreground">{`0${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`}</span>
        <button onClick={() => { if (playing) { window.speechSynthesis?.cancel(); setActive(segments.length); haptic(15); } else { setRun((r) => r + 1); } }}
          aria-label={playing ? "Stop" : "Say again"} className="grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft ring-[10px] ring-card active:scale-95 transition">
          {playing ? <Square className="h-7 w-7" fill="currentColor" /> : <RotateCcw className="h-7 w-7" />}
        </button>
        <span className="w-12 text-right text-xs font-semibold text-muted-foreground">{playing ? "Stop" : "Again"}</span>
      </div>
    </div>
  );
}

/* ---------------- bits ---------------- */
function Picks({ dishes }: { dishes: DecodedDish[] }) {
  return (
    <div className="mt-4 rounded-3xl border border-border bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Picked on this menu</p>
      {dishes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing yet — translations sit right on each dish.</p>
      ) : (
        <motion.ul layout className="mt-3 flex flex-wrap gap-2">
          <AnimatePresence>
            {dishes.map((d) => (
              <motion.li key={d.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring} className="rounded-full bg-secondary px-3 py-1.5">
                <span dir="auto" className="font-jp text-sm font-bold">{d.localName}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">{d.englishName}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

function Wave({ className = "", live = false }: { className?: string; live?: boolean }) {
  const bars = [8, 22, 34, 14, 40, 18, 28, 52, 20, 30, 12, 44, 24, 36, 10, 30, 46, 16, 26, 8];
  return (
    <div className={`flex items-center justify-between ${className}`} aria-hidden>
      {bars.map((h, i) => (
        <motion.span key={i} className={`w-[5px] rounded-full ${i % 5 === 3 ? "bg-primary-deep" : "bg-primary-foreground"}`}
          style={{ height: `${h * 1.4}%` }}
          animate={live ? { scaleY: [1, 0.3 + ((i * 7) % 10) / 8, 1] } : { scaleY: 1 }}
          transition={live ? { duration: 0.6 + (i % 4) * 0.15, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }} />
      ))}
    </div>
  );
}

function IconBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return <button aria-label={label} onClick={() => { haptic(6); onClick(); }} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card shadow-sm active:scale-95 transition">{children}</button>;
}
