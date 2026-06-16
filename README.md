# Ismail Mospah® — Portfolio

**Five** complete concepts, all static (no build step), all pulling real content +
real project images from [ismailmospah.framer.website](https://ismailmospah.framer.website/).
Every concept links to the others in its footer/dock.

| File | Concept |
|------|---------|
| `index.html` | **Lo-fi → Hi-fi** — light sketchbook that gains fidelity as you scroll |
| `work.html` | **The full notebook** — all 12 projects, filterable wall (sub-page of `index.html`) |
| `project.html?id=…` | **Case-study detail page** — data-driven from `js/projects-data.js` |
| `nebula.html` | **NEBULA** — immersive WebGL particle field (the showpiece) |
| `os.html` | **MospahOS** — interactive operating-system desktop |
| `gazette.html` | **The Mospah Gazette** — brutalist editorial newspaper w/ physics |
| `dark.html` | **Living design file** — Figma-canvas interface |

---

## `gazette.html` — "The Mospah Gazette" (editorial · physics)

A brutalist print newspaper: blackletter-scale masthead, double rules, justified
multi-column lead story with a drop cap, halftone (grayscale→color on hover) photos,
a breaking-news ticker, classifieds-style archive grid.

- **Matter.js physics hero**: skill chips (UX Research, UI, 60K+ users…) drop in,
  bounce off the walls, and are fully **draggable / throwable** with the mouse
- Rebuilds physics on resize; static flex-wrap fallback if Matter.js / reduced-motion
- GSAP headline line-reveals, counters, scroll rise-ins; Lenis smooth scroll
- Newsprint `#efece3` · ink `#14110d` · riso red `#ff3b2f`; Zodiak + Clash Display + General Sans

---

## `nebula.html` — "NEBULA" (immersive WebGL · award-tier)

The name **ISMAIL / MOSPAH** is built from thousands of GPU particles (sampled from
the rendered text) that **repel from the cursor** and flare white-hot near it. As you
scroll the hero, the letters **dissolve into a spinning spiral galaxy** that stays as a
living background for the whole page. Cyan→violet→pink additive-blended palette.

- Custom GLSL particle shader: text↔galaxy morph, cursor force-field, twinkle, intro assembly from scatter
- **Liquid distortion** on project images via animated SVG `feDisplacementMap` on hover
- 3D tilt cards, scroll-velocity skew on the whole page, magnetic nav, blend-mode custom cursor
- Lenis smooth scroll, SplitText word reveals, counters
- Full WebGL + reduced-motion + no-JS fallbacks (DOM name shows if WebGL is unavailable)

---

## `index.html` — "Lo-fi → Hi-fi" (light)

**Concept:** the site is a designer's paper sketchbook that *gains fidelity as you scroll* —
the product-design story told by the page itself. Hero = rough sketch (red-pen circle,
handwritten margin notes, sticky notes). About = wireframe. Work = mockups (taped index
cards). Contact = polished, shipped dark panel with a gradient glow — the only "hi-fi"
saturated element on the page.

### Signature details
- **Fidelity meter** (bottom-left) — live scroll progress: lo-fi sketch → wireframe → mockup → prototype → shipped ✓
- **Ink-trail cursor** — the pointer literally draws fading blue-ink strokes on the paper
- **Draggable sticky notes** with GSAP Draggable + inertia ("drag me 👋")
- **Hand-drawn SVG animations** that draw themselves: red circle around the name, margin arrows, stat rings, and a scroll-scrubbed **double-diamond** process diagram
- **Highlighter sweeps** over key phrases, taped polaroid-style case cards with hover notes
- Three.js "pencil sketch" wireframe solids breathing behind the hero, fading on scroll
- Preloader: a red scribble draws in ("sharpening pencils… inking lines…")

### Palette / type
Paper `#F7F3EB` · Ink `#16140F` · Red pen `#E8442E` · Blue ink `#1D3FBF` · Highlighter `#FFE93B`
Zodiak (display serif) · General Sans (body) · Caveat (handwriting) · JetBrains Mono (labels)

---

## `dark.html` — "A living design file" (dark)

The portfolio behaves like a Figma canvas: selection box with live W×H dims around the hero
name, redline measurements on hover, component chips, frame tags per section, fake
multiplayer cursors, inspector cursor with live x:y coords, Three.js shader particle field,
pinned horizontal process scroll. Figma semantic colors: `#0D99FF` / `#7B61FF` / `#F24822`.

---

## Stack

GSAP 3.13 (ScrollTrigger, SplitText, Draggable, InertiaPlugin) · Lenis · Three.js r160 — all CDN.
Open either HTML file directly or serve the folder. `prefers-reduced-motion` respected,
no-JS fallback included.
