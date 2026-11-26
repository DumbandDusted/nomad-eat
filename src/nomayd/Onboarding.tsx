import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Volume2 } from "lucide-react";
import { useState } from "react";
import { feel } from "./sound";

/** "Le Carnet" — a leather folio whose parchment pages turn to explain the app. */
export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1);
  const [translated, setTranslated] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const last = PAGES_N - 1;

  const go = (n: number) => {
    if (n < 0 || n > last || n === page) return;
    setDir(n > page ? 1 : -1);
    setPage(n);
    feel.page();
  };

  const body = [
    <Cover key="c" />,
    <Leaf key="t" kicker="I · Avant / Après" title="See the original, then the translation">
      <button onClick={() => { feel.toggle(); setTranslated((t) => !t); }} aria-label="Try the before and after switch" className="mx-auto mt-2 flex rounded-full border border-accent bg-card p-1 text-xs font-semibold">
        {["Original", "Translated"].map((l, i) => (
          <span key={l} className={`rounded-full px-3 py-1.5 transition ${translated === (i === 1) ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{l}</span>
        ))}
      </button>
      <div className="mt-4 rounded-xl border border-border bg-card p-4 text-left">
        {[["Sopa de marisco", "Seafood Soup"], ["Paella marinera", "Seafood Paella"], ["Pollo con almendras", "Chicken with Almonds"]].map(([es, en]) => (
          <p key={es} className="py-1 font-display text-lg">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={translated ? en : es} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="inline-block">{translated ? en : es}</motion.span>
            </AnimatePresence>
          </p>
        ))}
      </div>
      <Hint>Tap the switch</Hint>
    </Leaf>,
    <Leaf key="d" kicker="II · La sélection" title="Every dish is its own button">
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {["Burger", "Pizza", "Noodles", "Paella", "Ramen"].map((x) => {
          const on = picked.includes(x);
          return (
            <motion.button key={x} whileTap={{ scale: 0.92 }} aria-pressed={on}
              onClick={() => { (on ? feel.deselect : feel.select)(); setPicked((p) => (on ? p.filter((y) => y !== x) : [...p, x])); }}
              className={`flex items-center gap-1.5 rounded-full border px-4 py-2 font-display text-lg transition ${on ? "border-primary bg-primary text-primary-foreground" : "border-accent bg-card"}`}>
              {on && <Check className="h-4 w-4" />}{x}
            </motion.button>
          );
        })}
      </div>
      <Hint>{picked.length ? `${picked.length} chosen — just like on a real menu` : "Tap a few dishes"}</Hint>
    </Leaf>,
    <Leaf key="p" kicker="III · Les pages" title="Turn menu pages like paper">
      <div className="relative mx-auto mt-2 h-32 w-44">
        {[2, 1, 0].map((i) => (
          <motion.div key={i} className="absolute inset-0 rounded-lg border border-border bg-card shadow-sm" style={{ rotate: i * -4, x: i * -6 }}
            animate={i === 0 ? { rotateY: [0, -35, 0] } : {}} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
            <div className="m-3 space-y-2">{[70, 50, 80, 40].map((w, k) => <div key={k} className="h-1.5 rounded bg-muted" style={{ width: `${w}%` }} />)}</div>
          </motion.div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Swipe or tap the dots to move between pages of a long menu. Your picks stay put.</p>
      <Hint>Swipe this page to try it</Hint>
    </Leaf>,
    <Leaf key="s" kicker="IV · Au serveur" title="Your phone orders out loud">
      <div className="mt-2 rounded-xl border border-border bg-card p-4">
        <Volume2 className="mx-auto h-6 w-6 text-accent-foreground" />
        <p className="mt-2 font-display text-xl">Perdone, ¿podemos pedir?</p>
        <p className="text-sm text-muted-foreground">Excuse me, may we order?</p>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Hold the big button and Nomayd speaks politely in the waiter's language, with big subtitles to show them.</p>
    </Leaf>,
    <Leaf key="e" kicker="Bon appétit" title="Your dining journal awaits">
      <p className="text-sm text-muted-foreground">Every menu you open is saved with its original photo, ready to translate again.</p>
      <button onClick={() => { feel.done(); onFinish(); }} className="mx-auto mt-6 flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-soft active:scale-95 transition">
        Open my Dining Journal <ArrowRight className="h-4 w-4" />
      </button>
    </Leaf>,
  ];

  return (
    <div className="folio-leather relative flex min-h-0 flex-1 flex-col px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-[max(env(safe-area-inset-top),0.75rem)]">
      <div className="flex h-9 items-center justify-end pr-11">
        <button onClick={() => { feel.tap(); onFinish(); }} className="rounded-full border border-accent/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-accent">Skip to Menus</button>
      </div>
      <div className="relative mt-4 min-h-0 flex-1 [perspective:1600px]">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={page}
            custom={dir}
            variants={{
              enter: (d: number) => ({ rotateY: d > 0 ? 25 : -95, opacity: d > 0 ? 0.4 : 0 }),
              center: { rotateY: 0, opacity: 1 },
              exit: (d: number) => ({ rotateY: d > 0 ? -100 : 25, opacity: 0, zIndex: d > 0 ? 2 : 0 }),
            }}
            initial="enter" animate="center" exit="exit"
            transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
            style={{ transformOrigin: "left center" }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
            onDragEnd={(_, i) => { if (i.offset.x < -60) go(page + 1); else if (i.offset.x > 60) go(page - 1); }}
            className="folio-paper absolute inset-0 flex flex-col overflow-hidden rounded-r-2xl rounded-l-md p-7 text-center shadow-2xl"
          >
            {body[page]}
            {page < last && (
              <button aria-label="Turn page" onClick={() => go(page + 1)} className="absolute bottom-0 right-0 h-16 w-16">
                <motion.span className="absolute bottom-0 right-0 h-10 w-10 bg-linear-to-tl from-accent/70 to-secondary [clip-path:polygon(100%_0,0_100%,100%_100%)]"
                  animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-5 flex items-center justify-center gap-2">
        {Array.from({ length: PAGES_N }, (_, i) => (
          <button key={i} aria-label={`Page ${i + 1}`} onClick={() => go(i)} className={`h-1.5 rounded-full transition-all ${i === page ? "w-6 bg-accent" : "w-1.5 bg-accent/40"}`} />
        ))}
      </div>
    </div>
  );
}

const PAGES_N = 6;

function Cover() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center">
      <div className="rounded-full border border-accent px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-accent-foreground">Le Carnet</div>
      <h1 className="mt-6 font-display text-6xl italic">Nomayd</h1>
      <div className="my-5 h-px w-24 bg-accent" />
      <p className="max-w-[16rem] font-display text-xl leading-snug">Read any menu. Choose your dishes. Order out loud.</p>
      <p className="mt-10 text-xs uppercase tracking-[0.25em] text-muted-foreground">Turn the corner to begin →</p>
    </div>
  );
}

function Leaf({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col justify-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent-foreground/80">{kicker}</p>
      <h2 className="mx-auto mt-3 max-w-[17rem] font-display text-[2rem] leading-tight">{title}</h2>
      <div className="mx-auto my-4 h-px w-16 bg-accent" />
      {children}
    </div>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-xs italic text-muted-foreground">{children}</p>;
}
