/* ============================================================
   DOODLE MODE — a little joy.
   A floating pencil button. Turn it on and scribble anywhere on
   the page (scroll locks while drawing). Swap ink, undo, clear.
   Self-contained: injects its own UI + styles. On-brand with the
   sketchbook. Disabled for reduced-motion / touch-only is fine too.
   ============================================================ */

(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const COLORS = [
    { name: "red", v: "#e8442e" },
    { name: "blue", v: "#1d3fbf" },
    { name: "ink", v: "#16140f" },
    { name: "highlighter", v: "rgba(255,233,59,0.55)" },
  ];

  /* ---- styles ---- */
  const css = `
  .dood-fab{position:fixed;right:22px;bottom:22px;z-index:780;width:54px;height:54px;border-radius:50%;
    border:1.5px solid #14110d;background:#fffdf7;cursor:pointer;font-size:1.5rem;line-height:1;
    box-shadow:3px 5px 0 rgba(20,17,13,.18);transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .2s;
    display:grid;place-items:center}
  .dood-fab:hover{transform:translateY(-3px) rotate(-8deg)}
  .dood-fab.is-on{background:#16140f;color:#fff}
  .dood-tip{position:fixed;right:22px;bottom:84px;z-index:780;background:#16140f;color:#fff;
    font-family:'JetBrains Mono',monospace;font-size:.66rem;letter-spacing:.04em;padding:6px 11px;border-radius:8px;
    opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;pointer-events:none;white-space:nowrap}
  .dood-fab:hover + .dood-tip{opacity:1;transform:translateY(0)}
  #doodCanvas{position:fixed;inset:0;z-index:770;display:none;cursor:crosshair;touch-action:none}
  body.dood-active #doodCanvas{display:block}
  body.dood-active{overflow:hidden}
  .dood-bar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(20px);z-index:790;
    display:none;align-items:center;gap:10px;padding:9px 12px;background:#fffdf7;border:1.5px solid #14110d;
    border-radius:999px;box-shadow:3px 6px 18px rgba(20,17,13,.22);opacity:0;transition:opacity .25s,transform .25s}
  body.dood-active .dood-bar{display:flex;opacity:1;transform:translateX(-50%) translateY(0)}
  .dood-bar__pen{width:18px;height:18px;border-radius:50%;border:2px solid #14110d;cursor:pointer;padding:0;
    transition:transform .15s}
  .dood-bar__pen:hover{transform:scale(1.18)}
  .dood-bar__pen.is-sel{box-shadow:0 0 0 2px #fffdf7,0 0 0 4px #14110d}
  .dood-bar__btn{background:none;border:none;font:inherit;font-family:'Caveat',cursive;font-size:1.15rem;
    color:#14110d;cursor:pointer;padding:2px 8px;border-radius:8px}
  .dood-bar__btn:hover{background:#efece4}
  .dood-bar__sep{width:1px;height:20px;background:rgba(20,17,13,.2)}
  .dood-bar__hint{font-family:'Caveat',cursive;font-size:1.05rem;color:#5a554b}
  @media (hover:none){.dood-bar__hint{display:none}}
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  /* ---- elements ---- */
  const fab = el("button", "dood-fab", "✏️");
  fab.setAttribute("aria-label", "Toggle doodle mode");
  const tip = el("span", "dood-tip", "doodle on the page ✎");
  const canvas = el("canvas", "", "");
  canvas.id = "doodCanvas";
  const bar = el("div", "dood-bar", "");

  const penWrap = document.createDocumentFragment();
  const pens = COLORS.map((c, idx) => {
    const b = el("button", "dood-bar__pen" + (idx === 0 ? " is-sel" : ""), "");
    b.style.background = c.v;
    b.title = c.name;
    b.addEventListener("click", () => {
      cur = c.v;
      bar.querySelectorAll(".dood-bar__pen").forEach((p) => p.classList.remove("is-sel"));
      b.classList.add("is-sel");
    });
    penWrap.appendChild(b);
    return b;
  });
  bar.appendChild(penWrap);
  const sep1 = el("span", "dood-bar__sep", "");
  const undoBtn = el("button", "dood-bar__btn", "undo");
  const clearBtn = el("button", "dood-bar__btn", "clear");
  const doneBtn = el("button", "dood-bar__btn", "done ✓");
  const hint = el("span", "dood-bar__hint", "← draw anything");
  bar.append(sep1, undoBtn, clearBtn, doneBtn, hint);

  document.body.append(fab, tip, canvas, bar);

  /* ---- drawing state ---- */
  const ctx = canvas.getContext("2d");
  let cur = COLORS[0].v;
  let drawing = false;
  let strokes = []; // each: {color, pts:[{x,y}]}
  let active = false;

  function size() {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    redraw();
  }
  function redraw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.color.indexOf("rgba") === 0 ? 16 : 3.2;
      ctx.beginPath();
      s.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.stroke();
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    strokes.push({ color: cur, pts: [{ x: e.clientX, y: e.clientY }] });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    strokes[strokes.length - 1].pts.push({ x: e.clientX, y: e.clientY });
    redraw();
  });
  const stop = () => (drawing = false);
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);

  undoBtn.addEventListener("click", () => { strokes.pop(); redraw(); });
  clearBtn.addEventListener("click", () => { strokes = []; redraw(); });
  doneBtn.addEventListener("click", () => setActive(false));

  /* ---- block scrolling while active (works over Lenis too) ---- */
  function blockScroll(e) { if (active) { e.preventDefault(); e.stopPropagation(); } }

  function setActive(on) {
    active = on;
    document.body.classList.toggle("dood-active", on);
    fab.classList.toggle("is-on", on);
    fab.textContent = on ? "✕" : "✏️";
    if (on) {
      size();
      if (window.__lenis && window.__lenis.stop) window.__lenis.stop();
      addEventListener("wheel", blockScroll, { passive: false, capture: true });
      addEventListener("touchmove", blockScroll, { passive: false, capture: true });
    } else {
      if (window.__lenis && window.__lenis.start) window.__lenis.start();
      removeEventListener("wheel", blockScroll, { capture: true });
      removeEventListener("touchmove", blockScroll, { capture: true });
    }
  }

  fab.addEventListener("click", () => setActive(!active));
  addEventListener("resize", () => { if (active) size(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && active) setActive(false); });

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
})();
