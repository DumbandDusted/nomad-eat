import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Camera, Check, ChevronRight, Image as ImageIcon, LayoutList, Layers, Minus, Plane, Plus, RotateCcw, Square, Volume2, Wifi, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import menuAsset from "@/assets/demo-menu.png.asset.json";
import { StyleSwitcher } from "@/components/StyleSwitcher";
import { DEMO_DISHES, IMG_W, PAGES, composeOrder, haptic, type DecodedDish, type Segment } from "@/nomayd/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nomayd — tap dishes, order out loud" },
      { name: "description", content: "Translate a menu in place, pick your dishes, and let your phone order politely in the local language." },
      { property: "og:title", content: "Nomayd — tap dishes, order out loud" },
      { property: "og:description", content: "In-place menu translation and spoken ordering that works offline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: App,
});

type Screen = "home" | "menu" | "order" | "speak";
const spring = { type: "spring", stiffness: 420, damping: 32 } as const;

function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const u = () => setOn(navigator.onLine);
    u();
    window.addEventListener("online", u);
    window.addEventListener("offline", u);
    return () => { window.removeEventListener("online", u); window.removeEventListener("offline", u); };
  }, []);
  return on;
}

function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]); // current page picks, not yet added
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sheet, setSheet] = useState<DecodedDish[] | null>(null);

  const byId = useMemo(() => Object.fromEntries(DEMO_DISHES.map((d) => [d.id, d])), []);
  const cartItems = Object.entries(cart).filter(([, q]) => q > 0).map(([id, qty]) => ({ dish: byId[id]!, qty }));

  const addSelection = () => {
    const picked = selected.map((id) => byId[id]!);
    setCart((c) => { const n = { ...c }; picked.forEach((d) => { n[d.id] = (n[d.id] ?? 0) + 1; }); return n; });
    setSelected([]);
    return picked;
  };

  const onFabTap = () => {
    if (selected.length === 0 && cartItems.length === 0) { haptic([20, 40, 20]); return; }
    haptic(18);
    setSheet(addSelection());
  };
  const onFabHold = () => {
    haptic([30, 30, 60]);
    addSelection();
    setSheet(null);
    setScreen("speak");
  };

  return (
    <div className="mx-auto flex h-dvh max-w-[440px] flex-col overflow-hidden bg-background">
      <StyleSwitcher />
      <AnimatePresence mode="wait" initial={false}>
        {screen === "home" && (
          <Slide key="home"><Home onDemo={() => { haptic(); setPage(0); setScreen("menu"); }} /></Slide>
        )}
        {screen === "menu" && (
          <Slide key="menu">
            <MenuScreen
              page={page}
              setPage={setPage}
              selected={selected}
              cartCount={cartItems.reduce((a, b) => a + b.qty, 0)}
              toggle={(id) => { haptic(10); setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); }}
              onBack={() => setScreen("home")}
              onTap={onFabTap}
              onHold={onFabHold}
            />
          </Slide>
        )}
        {screen === "order" && (
          <Slide key="order">
            <OrderScreen
              items={cartItems}
              setQty={(id, q) => { haptic(8); setCart((c) => ({ ...c, [id]: Math.max(0, q) })); }}
              onBack={() => setScreen("menu")}
              onSpeak={() => { haptic([20, 30, 40]); setScreen("speak"); }}
            />
          </Slide>
        )}
        {screen === "speak" && (
          <Slide key="speak">
            <SpeakScreen segments={composeOrder(cartItems)} onClose={() => setScreen("order")} />
          </Slide>
        )}
      </AnimatePresence>

      <AddedSheet
        dishes={sheet}
        total={cartItems.length}
        onClose={() => setSheet(null)}
        onMore={() => { setSheet(null); setPage((p) => (p + 1) % PAGES.length); haptic(); }}
        onDone={() => { setSheet(null); haptic([15, 25, 15]); setScreen("order"); }}
      />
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

function NetBadge() {
  const online = useOnline();
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm">
      {online ? <Wifi className="h-3.5 w-3.5 text-jade" /> : <Plane className="h-3.5 w-3.5 text-jade" />}
      {online ? "On-device" : "Offline · On-device"}
    </span>
  );
}

/* ---------------- Home ---------------- */
function Home({ onDemo }: { onDemo: () => void }) {
  const [note, setNote] = useState(false);
  return (
    <div className="flex flex-1 flex-col">
      <div className="relative rounded-b-[2.5rem] bg-primary px-6 pb-10 pt-[max(env(safe-area-inset-top),1.25rem)] text-primary-foreground">
        <div className="flex items-center justify-between">
          <span className="font-display text-2xl">nomayd</span>
          <NetBadge />
        </div>
        <p className="mt-10 text-sm opacity-80">Japanese → English</p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-[1.05]">Point. Tap.<br />Order out loud.</h1>
        <p className="mt-4 max-w-[19rem] text-[15px] leading-relaxed opacity-85">Translations sit right on the menu. Pick your dishes and your phone asks for them politely.</p>
        <Wave className="mt-8 h-16" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6">
        <button onClick={onDemo} className="group flex items-center gap-4 rounded-3xl bg-card p-4 text-left shadow-soft active:scale-[0.98] transition">
          <img src={menuAsset.url} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover object-top" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">Try the demo menu</p>
            <p className="text-sm text-muted-foreground">Chicken bowl shop · 2 pages</p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition group-active:translate-x-1" />
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => { haptic(); setNote(true); }} className="flex items-center justify-center gap-2 rounded-2xl bg-secondary py-4 font-semibold text-secondary-foreground active:scale-[0.97] transition"><Camera className="h-5 w-5" />Scan</button>
          <button onClick={() => { haptic(); setNote(true); }} className="flex items-center justify-center gap-2 rounded-2xl bg-secondary py-4 font-semibold text-secondary-foreground active:scale-[0.97] transition"><ImageIcon className="h-5 w-5" />Gallery</button>
        </div>
        <AnimatePresence>
          {note && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-accent px-4 py-3 text-sm text-accent-foreground">
              Live scanning runs on the on-device reader in the Android build. Use the demo menu to try the full flow here.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------------- Menu ---------------- */
function MenuScreen(p: { page: number; setPage: (n: number) => void; selected: string[]; cartCount: number; toggle: (id: string) => void; onBack: () => void; onTap: () => void; onHold: () => void }) {
  const [view, setView] = useState<"overlay" | "list">("overlay");
  const pg = PAGES[p.page]!;
  const dishes = DEMO_DISHES.filter((d) => d.page === p.page);
  const cropH = pg.y1 - pg.y0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 pb-3 pt-[max(env(safe-area-inset-top),1rem)]">
        <IconBtn onClick={p.onBack} label="Back"><ArrowLeft className="h-5 w-5" /></IconBtn>
        <div className="min-w-0">
          <p className="truncate font-display text-xl leading-tight">{pg.label}</p>
          <div className="mt-1 flex gap-1.5">
            {PAGES.map((_, i) => (
              <button key={i} aria-label={`Page ${i + 1}`} onClick={() => { haptic(6); p.setPage(i); }} className={`h-1.5 rounded-full transition-all ${i === p.page ? "w-6 bg-primary" : "w-1.5 bg-border"}`} />
            ))}
          </div>
        </div>
        <div className="flex rounded-full bg-secondary p-1">
          {(["overlay", "list"] as const).map((v) => (
            <button key={v} aria-label={v} onClick={() => { haptic(6); setView(v); }} className="relative grid h-8 w-10 place-items-center rounded-full">
              {view === v && <motion.span layoutId="seg" className="absolute inset-0 rounded-full bg-card shadow-sm" transition={spring} />}
              {v === "overlay" ? <Layers className="relative h-4 w-4" /> : <LayoutList className="relative h-4 w-4" />}
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-36">
        {view === "overlay" ? (
          <motion.div key={`o${p.page}`} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-3xl shadow-soft" style={{ aspectRatio: `${IMG_W} / ${cropH}`, containerType: "inline-size" }}>
            <img src={menuAsset.url} alt="Menu page" className="absolute left-0 w-full max-w-none select-none" style={{ top: `${(-pg.y0 / cropH) * 100}%` }} draggable={false} />
            {dishes.map((d, i) => <OverlayPill key={d.id} dish={d} y0={pg.y0} cropH={cropH} index={i} on={p.selected.includes(d.id)} onClick={() => p.toggle(d.id)} />)}
          </motion.div>
        ) : (
          <ul className="flex flex-col gap-2">
            {dishes.map((d, i) => {
              const on = p.selected.includes(d.id);
              return (
                <motion.li key={d.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <button onClick={() => p.toggle(d.id)} className={`flex w-full items-center gap-3 rounded-3xl p-4 text-left transition active:scale-[0.98] ${on ? "bg-accent ring-2 ring-primary" : "bg-card"}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-jp text-lg font-bold">{d.localName}</p>
                      <p className="truncate text-sm text-muted-foreground">{d.englishName}</p>
                    </div>
                    <span className="shrink-0 text-sm font-bold">{d.priceText}</span>
                    <Tick on={on} />
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
        <Picks ids={p.selected} />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {p.selected.length ? `${p.selected.length} selected · tap the button to add` : "Tap each dish you want. Hold the button to order instantly."}
        </p>
      </div>

      <BottomBar count={p.selected.length} cartCount={p.cartCount} onTap={p.onTap} onHold={p.onHold} />
    </div>
  );
}

function OverlayPill({ dish, y0, cropH, on, onClick, index }: { dish: DecodedDish; y0: number; cropH: number; on: boolean; onClick: () => void; index: number }) {
  const { x, y, w, h } = dish.box;
  const name = dish.englishName;
  const lines = name.length > 14 && w / h < 5.5 ? (w / h < 1.8 ? 3 : 2) : 1;
  const perLine = Math.ceil(name.length / lines);
  const fs = Math.min((h / lines) * 0.78, w / (perLine * 0.56));
  return (
    <motion.button
      onClick={onClick}
      aria-pressed={on}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: on ? 1.04 : 1, y: on ? -2 : 0 }}
      transition={{ ...spring, delay: index * 0.025 }}
      className={`absolute flex items-center justify-center rounded-[0.35em] text-center font-extrabold leading-[1.05] tracking-tight transition-colors ${on ? "bg-primary text-primary-foreground shadow-soft ring-2 ring-card" : "bg-card/95 text-menu-ink shadow-sm"}`}
      style={{ left: `${(x / IMG_W) * 100}%`, top: `${((y - y0) / cropH) * 100}%`, width: `${(w / IMG_W) * 100}%`, height: `${(h / cropH) * 100}%`, fontSize: `${(fs / IMG_W) * 100}cqw` }}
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

/* ---------------- Added sheet ---------------- */
function AddedSheet({ dishes, total, onClose, onMore, onDone }: { dishes: DecodedDish[] | null; total: number; onClose: () => void; onMore: () => void; onDone: () => void }) {
  return (
    <AnimatePresence>
      {dishes && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-foreground/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[1.75rem] bg-card px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-3" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={spring}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, i) => { if (i.offset.y > 90) onClose(); }}>
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-border" />
            <p className="text-sm font-semibold text-primary">{dishes.length ? `Added ${dishes.length}` : "Your order"} · {total} dish{total === 1 ? "" : "es"} total</p>
            <h2 className="mt-1 font-display text-2xl">Anything else?</h2>
            {dishes.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2">
                {dishes.map((d, i) => (
                  <motion.li key={d.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.05 }} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-jp text-lg font-bold">{d.localName}</p>
                      <p className="truncate text-xs text-muted-foreground">{d.englishName}</p>
                    </div>
                    <Check className="h-4 w-4 shrink-0 text-jade" />
                  </motion.li>
                ))}
              </ul>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={onMore} className="rounded-2xl bg-secondary py-4 font-bold text-secondary-foreground active:scale-[0.97] transition">Add more items</button>
              <button onClick={onDone} disabled={total === 0} className="rounded-2xl bg-primary py-4 font-bold text-primary-foreground shadow-soft active:scale-[0.97] transition disabled:opacity-40">That's all</button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Order list ---------------- */
function OrderScreen({ items, setQty, onBack, onSpeak }: { items: { dish: DecodedDish; qty: number }[]; setQty: (id: string, q: number) => void; onBack: () => void; onSpeak: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 px-4 pb-2 pt-[max(env(safe-area-inset-top),1rem)]">
        <IconBtn onClick={onBack} label="Back to menu"><ArrowLeft className="h-5 w-5" /></IconBtn>
        <span className="flex-1" />
        <NetBadge />
      </header>
      <div className="px-6 pt-2">
        <p className="text-sm text-muted-foreground">Show or say</p>
        <h1 className="font-display text-[2rem] leading-tight">Your order</h1>
      </div>
      <ul className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <AnimatePresence initial={false}>
          {items.map(({ dish, qty }) => (
            <motion.li key={dish.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-2 flex items-center gap-3 rounded-3xl bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="font-jp text-2xl font-bold leading-tight">{dish.localName}</p>
                <p className="mt-1 text-xs text-muted-foreground">{dish.romanized} · {dish.englishName}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1 rounded-full bg-muted p-1">
                <button aria-label="Less" onClick={() => setQty(dish.id, qty - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-card">{qty === 1 ? <X className="h-4 w-4" /> : <Minus className="h-4 w-4" />}</button>
                <span className="w-6 text-center font-bold">{qty}</span>
                <button aria-label="More" onClick={() => setQty(dish.id, qty + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-card"><Plus className="h-4 w-4" /></button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        {items.length === 0 && <p className="py-16 text-center text-muted-foreground">No dishes yet — head back and tap a few.</p>}
      </ul>
      <div className="px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-2">
        <button onClick={onSpeak} disabled={!items.length} className="flex h-16 w-full items-center justify-center gap-3 rounded-full bg-primary text-lg font-bold text-primary-foreground shadow-soft transition active:scale-[0.98] disabled:opacity-40">
          <Volume2 className="h-6 w-6" /> Speak my order
        </button>
      </div>
    </div>
  );
}

/* ---------------- Speak ---------------- */
function SpeakScreen({ segments, onClose }: { segments: Segment[]; onClose: () => void }) {
  const [active, setActive] = useState(-1);
  const [run, setRun] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const playing = active >= 0 && active < segments.length;

  useEffect(() => {
    let cancelled = false;
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const voice = synth?.getVoices().find((v) => v.lang.startsWith("ja"));
    const say = (i: number) => {
      if (cancelled) return;
      if (i >= segments.length) { setActive(segments.length); haptic([10, 40, 10]); return; }
      setActive(i);
      haptic(8);
      const next = () => window.setTimeout(() => say(i + 1), 180);
      if (synth && voice) {
        const u = new SpeechSynthesisUtterance(segments[i]!.local);
        u.lang = "ja-JP"; u.voice = voice; u.rate = 0.9;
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
  }, [run, segments]);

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
        <p className="font-jp text-[1.7rem] font-bold leading-[1.6]">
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
function Picks({ ids }: { ids: string[] }) {
  const dishes = ids.map((id) => DEMO_DISHES.find((d) => d.id === id)!).filter(Boolean);
  return (
    <div className="mt-4 rounded-3xl bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Picked on this page</p>
      {dishes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing yet — translations sit right on each dish.</p>
      ) : (
        <motion.ul layout className="mt-3 flex flex-wrap gap-2">
          <AnimatePresence>
            {dishes.map((d) => (
              <motion.li key={d.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring} className="rounded-full bg-accent px-3 py-1.5">
                <span className="font-jp text-sm font-bold text-accent-foreground">{d.localName}</span>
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

function Tick({ on }: { on: boolean }) {
  return (
    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
      <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring}><Check className="h-4 w-4" strokeWidth={3} /></motion.span>}</AnimatePresence>
    </span>
  );
}

function IconBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return <button aria-label={label} onClick={() => { haptic(6); onClick(); }} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card shadow-sm active:scale-95 transition">{children}</button>;
}
