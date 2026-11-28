# nomad eat

I WANT THE APP TO HAVE AN OVERLAY TRANSLATION JUST LIKE IT EXISTS IN THE FIRST MENU IMAGE ATTACHED, IT NEEDS TO EITHER MATCH THE COLOUR AND FONT SIZE OF THE MENU ITSELF OR DISPLAY IT JUST LIKE IT DOES IN THE APP. ALSO EACH MENU ITEM NEEDS TO BE A SEPERATE ITEM, SO A DISH EXAMPLE: BURGER, PIZZA, NOODLES NEED TO BE 3 DIFFERENT WORDS NOT IN A PARAGRAPH OR SENTENCE, AND THERE NEEDS TO EXIST AN OPTION TO SELECT THE FOOD WE WANT. SO I CAN CLICK ON JUST BURGER OR NOODLES TO HIGHLIGHT IT AND THEN CLICK A ROUND BUTTON ON THE BOTTOM CENTRE AFTER ELECTION, IT CAN THEN LOAD THOSE TWO DISHES AND THEIR ORIGINAL NAME FROM THE LANGUAGE THE MENU ORIGINALLY IS IN, THEN THE APP ASKS FOR THE OPTION TO ADD MORE ITEMS (SO SELECTIONS CAN BE FROM MULTIPLE PAGES, AND ONCE DONE, CAN PRESS THE CIRCLE BUTTON AGAIN AND THEN CLICK ON THATS ALL AND THE APP LISTS OUT ALL THE FOOD/DRINK ITEMS IN A LIST IN THE ORIGINAL LANGUAGE WITH SMALLER FONT ENGLISH CONVERSION BELOW EACH ITEM TO WHATEVER HOWEVER THAT WORD CAN BE SPELLED IN ENGLISH AND THEN CLICKING ON ABOTTON ON THIS PAGE STARTS THE APP SPEAKER AND IT LISTS OUT EACH DISH IN A LOCAL PRONOUNCIATION TO PLACE THE ORDER ORALLY FOR YOU, WHILE THIS IS BEING DONE, THERE NEEDS TO BE THE TEXT IT IS SPEAKING OUT ON THE SCREEN IN LOCAL LANGUAGE JUST IN CASE THE WAITER WANTS TO READ INSTEAD OF JUST LISTENING. THE ENTIRE THING NEEDS TO BE A SEAMLESS EXPERIENCE WITH GOOD HAPTICKS, INTERACTIVE UI, ROUNDED UI, NON AI NON NEON AND ALL THAT SHIT, I WILL GIVE MORE REFEERENCES FOR UI IF NEEDED BUT TH ENTIRE STRUCTURE OF THE APP HAS TO BE IN A FLOW, NO WASTE SPACE OR CROWDING, EVERYTHING NEEDS TO LOOK INTENTIONAL. HOLDING THE CENTRE BUTTON FOR A FEW SECONDS CAN DIRECTLY START THE TRANSCRIBING BY SPEAKING OUT THE DISHES SELECTED WHILE ALSO DISPLAYING THEM. UI IS A PRIORITY, UI NEED TO LOOK  INTENTIONAL,IN ONE FLOW.  HERE ARE THE TECHNICAL SPECS:

# Lovable One-Shot Prompt — Nomayd Android UI Prototype

Build **Nomayd** — the complete, pixel-perfect UI prototype of a native Android app. Nomayd is an offline-first travel companion and menu translator: you point your camera at a menu in a language you can't read, tick the dishes you want, press one button, and your phone politely orders them out loud in the local language while showing on-screen exactly what it's saying. It works in airplane mode, powered by hybrid on-device AI (Gemini Nano on-device, cloud Gemini as fallback).

This is currently a hackathon project (#BuildHybridAI 2026). The entire Kotlin backend already exists. What you are building is the **full UI layer as a mobile-first, installable PWA (React + TypeScript + Vite + Tailwind + shadcn/ui + framer-motion + lucide-react)** that behaves exactly like the production Android app: it must feel like native Material You / Material 3 Android — not like a website. A demo judge will run it on a real phone browser. Everything below must actually work with real browser APIs and a typed mock service layer that mirrors the native backend 1:1 (interface names included), so this prototype can later be ported to Jetpack Compose with zero redesign.

---

## 1. Attached screenshots — how to use them

I am attaching UI screenshots I love:
1. `image.png` (first attached image) showing in-place translation overlays positioned directly over the Japanese menu items (such as "Oyako Chicken Bowl", "Salad Set", "Potato Salad Set", "Pickles Set", "Kimchi Set", "Fried Chicken Set", prices, "Fried Chicken Meal & Bowl", etc.). The app must support an interactive camera/photo menu overlay view where translated dish pills or badges sit directly over the menu items in context, each item is distinctly separated and tappable to select/highlight.
2. `image-2.png` (second attached image) showing a warm, organic terracotta/orange rounded card design with waveform, timer, clean circular controls, and soft shadows. No generic neon AI vibes — warm, grounded, intentional, editorial aesthetic.

## 2. Product & persona

- **User:** a traveler abroad who cannot read the local script. One hand holds the phone; the other holds food. Thumb-reachable everything.
- **Languages:** "My language" (UI + English back-translations; default `en`, configurable) and "Local language" (destination language of the current trip; default `ja` Japanese, configurable from a curated list of ~30 languages with flags: ja, ko, zh-CN, zh-TW, th, vi, id, ms, fr, de, es, pt, it, nl, sv, no, da, fi, pl, cs, hu, ro, el, tr, ar, he, hi, ru, uk).
- **Core promise, always visible in the product's soul:** *it works offline.* Every AI response carries a source badge — ✈️ "On-device" or ☁️ "Cloud" — and there is a persistent network indicator. The offline story is the hero of the demo; never let the UI hide it.

## 3. Platform frame (Android, not web)

- Design for a **Pixel-class viewport (412×915 dp)** and every phone size down to 360×640; it must fill real phone screens edge-to-edge with no browser-style chrome feel.
- Use a **Material 3 Android shell**: bottom navigation bar (not tabs at the top), FAB-style emphasis where specified, predictive-back-style transitions (framer-motion shared layouts + slide/fade), snackbar-style toasts, bottom sheets for secondary actions, Android-style dialogs.
- Respect safe areas (status bar, gesture bar). Use `dvh` units, `overscroll-behavior: none`, no horizontal scroll ever, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`.
- Add PWA manifest + service worker (offline loadable shell), theme-color meta, icons. `navigator.vibrate` haptic taps on: dish tick, order confirmation, TTS start, STT partial→final, errors.
- No `alert()`/`confirm()`. All confirmations are Android-styled dialogs/sheets.
- Orientation: portrait-locked UI (show a tasteful "please rotate" state only if needed — never break).

## 4. Design system (fallback floor — screenshots take priority)

**Theme:** dark-first (travel-at-night, restaurant-lighting vibe) with a polished light theme toggle; default follows `prefers-color-scheme`. Both themes must be flawless.

- **Palette (dark):** background `#0F1115` with elevated surfaces `#171A20` / `#1E222A`; primary **saffron/amber `#F5A623`** (appetite, warmth, lantern light); secondary **jade/teal `#2EC4A6`** (offline/on-device signal); tertiary **coral `#FF6B6B`** (allergens/hot spice); cloud-blue `#5B9DFF` only for cloud-badge states; text high-emphasis `#F2F3F5`, medium `rgba(242,243,245,0.64)`, disabled `0.38`.
- **Palette (light):** warm off-white `#FAF7F2`, cards `#FFFFFF`, same accent family, deeper amber `#B26E00` for AA contrast.
- **Type:** pair a distinctive editorial display face (e.g., "Fraunces" or "Instrument Serif") for screen titles and the giant spoken-order text with a clean geometric UI face (e.g., "Space Grotesk" or "Manrope") for everything else. Local scripts (Japanese/Korean/Chinese) must render in a proper system CJK stack — never tofu. Big, confident sizes: display 34/40, title 22, body 16, caption 13.
- **Shapes:** generous organic radii — cards 24px, chips full-pill, sheets 28px top, buttons 16px (the ORDER button is a 64px-tall pill).
- **Depth & texture:** soft colored glows on primary actions (amber halo), subtle film-grain or mesh-gradient ambient backgrounds (very low opacity), glassmorphism *only* on the floating selection bar and bottom sheets.
- **Motion is a feature (framer-motion):** 
  - Scanning: animated laser-sweep + corner reticle pulse over the viewfinder.
  - Decode: skeleton cards stagger-fade in as dishes "materialize"; ✈️ badge pops with a spring.
  - Order flow: ticking a dish lifts the card slightly + checkmark spring; bottom bar morphs up (shared layout) into the order sheet.
  - Speaking: words illuminate **karaoke-style** as TTS pronounces them (see §6.5).
  - Listening: live waveform/orb reacts to mic amplitude.
- **Micro-states everywhere:** every async surface has designed loading, empty, and error states (detailed per screen below). Nothing is ever a blank area or a spinner-only screen.

## 5. App architecture for the prototype

**Stack:** Vite + React 19 + TypeScript (strict), Tailwind + shadcn/ui, framer-motion, lucide-react, Zustand for app state, `localforage`/IndexedDB for persistence. No Supabase, no auth, no real backend, no external API calls — this is a self-contained, fully-mockable device prototype.

**Service layer = a mirror of the native Kotlin backend.** Create `src/nomayd/` with these exact typed contracts (so the Compose port is mechanical):

```ts
enum AiSource { ON_DEVICE, IN_CLOUD }
interface AiAnswer<T> { value: T; source: AiSource; model: string; latencyMs: number; }

interface DecodedDish {
  id: string; localName: string; englishName: string; romanized: string;
  description: string; ingredients: string[]; allergens: string[];
  spiceLevel: 0|1|2|3; dietaryTags: string[];
  priceText: string; priceValue: number|null; confidence: number;
  overlayBox?: { x: number; y: number; width: number; height: number }; // normalized coords for in-situ overlay
}
interface DecodedMenu { menuLanguage: string; restaurantContext: string; dishes: DecodedDish[]; imageUrl?: string; }

interface PoliteOrder {
  spokenLocal: string; spokenRomanized: string; spokenEnglish: string;
  shortLocal: string; shortRomanized: string; shortEnglish: string;
  likelyReplies: { local: string; romanized: string; english: string }[];
}
interface HeardReply {
  heardLocal: string; romanized: string; englishTranslation: string;
  needsFromUser: boolean; suggestedResponseLocal?: string;
  suggestedResponseRomanized?: string; suggestedResponseEnglish?: string;
}

// Mirrors dev.nomayd.app.Graph
const Graph = {
  ocr:            { recognize(img, langHint): Promise<string> },
  menuDecoder:    { decode(ocrText, langHint): Promise<AiAnswer<DecodedMenu>> },
  orderComposer:  { compose(dishes, localLanguage): Promise<AiAnswer<PoliteOrder>> },
  replyInterpreter:{ interpret(heardText, localLanguage, orderedDishes): Promise<AiAnswer<HeardReply>> },
  orderSpeaker:   OrderSpeaker,       // REAL: SpeechSynthesis wrapper
  waiterListener: WaiterListener,     // REAL: SpeechRecognition wrapper → {Partial|Final|Failed}
  phraseTranslator:{ translate(text, from, to): Promise<string> },
  menuDao:        { insert, observeAll, byId, delete },            // IndexedDB-backed Room mirror
  onDeviceModel:  { status(): 'Available'|'Downloadable'|'Downloading'|'Unavailable', download(): AsyncIterable<progress> },
};
```

**Real browser superpowers:**
- Camera: `getUserMedia` live viewfinder, gallery upload, and "Try demo menu" (includes the attached Japanese menu image with overlay coordinates!).
- Interactive Menu Overlay View: Users can toggle between "Overlay" (translation placed directly on image) and "List" view. Each dish is an individual clickable item with highlighted state.
- Bottom center circular button with tap to add/confirm and long-press (hold 1.5s) to directly jump into oral ordering speech!
- "Add more items" flow: allows multi-page capture/selection before finalizing with "That's all".
- Real SpeechSynthesis TTS with karaoke word highlighting and waiter-facing screen in local language + romanized subtitles.
- Real/simulated SpeechRecognition listener with waveform orb and suggested waiter reply handler.
- Comprehensive demo drawer (long press logo or ?demo=1) with full automated happy-path walkthrough.

Build the entire app with complete flows, beautiful typography, tactile haptics, and responsive Material 3 layout.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e80b1df9-998b-4cb7-b3ad-b133e829b94d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
