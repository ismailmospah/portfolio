# Ismail Mospah — Portfolio

Interactive portfolio for **Ismail Mospah**, Product Designer (Cairo, Egypt).
A designer's **sketchbook** that gains fidelity as you scroll — sketch → wireframe →
mockup → shipped. Static site, no build step.

## Pages
| File | Page |
|------|------|
| `index.html` | Home — the sketchbook hero, about, work, process, experience, contact |
| `work.html` | All projects — a filterable wall of the full archive |
| `project.html?id=…` | Case-study detail page (data-driven from `js/projects-data.js`) |

## Signature interactions
- **Lo-fi → Hi-fi**: a fidelity meter tracks scroll progress through the page
- **Ink-trail cursor** that draws on the paper, **draggable sticky notes**
- Hand-drawn SVG that animates in (red circle, arrows, stat rings, double-diamond)
- **Doodle Mode** (✏️ bottom-right) — draw anywhere on the page
- Mobile menu, magnetic buttons, counters, smooth scroll
- Real project images + a Three.js "pencil sketch" background

## Stack
GSAP (ScrollTrigger, SplitText, Draggable), Lenis, Three.js — all via CDN.
Fonts: Zodiak, General Sans, Caveat, JetBrains Mono.

## Run / deploy
Static — open `index.html`, or serve the folder (`python3 -m http.server`).
Deploys as-is to Vercel / Netlify / GitHub Pages (no build, output = repo root).

## Content
All copy, projects and images come from
[ismailmospah.framer.website](https://ismailmospah.framer.website/).
Edit project case-study content in `js/projects-data.js`.
