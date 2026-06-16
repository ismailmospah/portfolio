/* ============================================================
   PROJECT DETAIL — read ?id=, render from window.PROJECTS,
   then wire reveals, cursor, ink-trail, reading bar.
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";
  const root = document.getElementById("proj");
  const DATA = window.PROJECTS || {};
  const ORDER = window.PROJECT_ORDER || Object.keys(DATA);

  const id = new URLSearchParams(location.search).get("id");
  const p = id && DATA[id];

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  if (!p) {
    root.innerHTML =
      '<div class="pmiss"><h1>Page not found</h1><p>That case study doesn\'t exist (yet).</p>' +
      '<a class="btn btn--ink" href="work.html" data-magnetic>← See all projects</a></div>';
    document.title = "Not found — Ismail Mospah";
    boot();
    return;
  }

  document.title = p.title + " — Ismail Mospah ✎";

  /* ---- meta ---- */
  const metaHtml = Object.entries(p.meta || {})
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join("");

  /* ---- blocks ---- */
  const blocksHtml = (p.blocks || [])
    .map((b) => `<div class="pblock" data-reveal><h2>${esc(b.title)}</h2><p>${esc(b.body)}</p></div>`)
    .join("");

  /* ---- gallery ---- */
  let galleryHtml = "";
  if (p.gallery && p.gallery.length) {
    galleryHtml =
      '<section class="pgallery"><p class="pgallery__head" data-reveal>// selected screens</p><div class="pgallery__grid">' +
      p.gallery.map((src) => `<figure class="pshot" data-reveal><img src="${esc(src)}" alt="${esc(p.title)} screen" loading="lazy"/></figure>`).join("") +
      "</div></section>";
  }

  /* ---- tags ---- */
  const tagsHtml = (p.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");

  /* ---- prev / next ---- */
  const i = ORDER.indexOf(id);
  const prev = i > 0 ? DATA[ORDER[i - 1]] && ORDER[i - 1] : null;
  const next = i < ORDER.length - 1 ? DATA[ORDER[i + 1]] && ORDER[i + 1] : null;
  const prevHtml = prev
    ? `<a href="project.html?id=${prev}" data-cursor="view"><span class="pnav__lbl">← Previous</span><span class="pnav__ttl">${esc(DATA[prev].title)}</span></a>`
    : `<a class="pnav__none"><span class="pnav__lbl">← Previous</span><span class="pnav__ttl">—</span></a>`;
  const nextHtml = next
    ? `<a href="project.html?id=${next}" data-cursor="view"><span class="pnav__lbl">Next →</span><span class="pnav__ttl">${esc(DATA[next].title)}</span></a>`
    : `<a class="pnav__none"><span class="pnav__lbl">Next →</span><span class="pnav__ttl">—</span></a>`;

  root.innerHTML = `
    <header class="ph">
      <p class="ph__top mono">
        <a href="work.html" data-cursor="view">all projects</a> /
        <span class="ph__cat">${esc(p.category || "")}</span>
      </p>
      <h1 class="ph__title">${esc(p.title)}${p.note ? `<span class="ph__note">${esc(p.note)}</span>` : ""}</h1>
      <p class="ph__summary">${esc(p.summary || "")}</p>
      <dl class="ph__meta">${metaHtml}</dl>
    </header>

    <section class="pcover" data-reveal>
      <div class="pcover__frame"><span class="pcover__tape"></span><img src="${esc(p.cover)}" alt="${esc(p.title)}"/></div>
    </section>

    <section class="pbody">
      ${p.overview ? `<p class="poverview dropcap" data-reveal>${esc(p.overview)}</p>` : ""}
      <div class="pblocks">${blocksHtml}</div>
    </section>

    ${galleryHtml}

    <section class="plive">
      <div class="ptags">${tagsHtml}</div>
      ${p.live ? `<a class="btn btn--ink" href="${esc(p.live)}" target="_blank" rel="noopener" data-magnetic data-cursor="view">View live case study <i>↗</i></a>` : ""}
    </section>

    <nav class="pnav">${prevHtml}${nextHtml}</nav>
  `;

  boot();

  /* ============ interactions ============ */
  function boot() {
    /* ink-trail cursor */
    if (!reduced && !window.matchMedia("(hover: none)").matches) {
      const canvas = document.getElementById("ink");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        let pts = [];
        const resize = () => { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio); };
        resize(); addEventListener("resize", resize);
        addEventListener("pointermove", (e) => pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }));
        const LIFE = 650;
        (function draw() {
          requestAnimationFrame(draw);
          ctx.clearRect(0, 0, innerWidth, innerHeight);
          const now = performance.now();
          pts = pts.filter((q) => now - q.t < LIFE);
          ctx.lineCap = "round";
          for (let k = 1; k < pts.length; k++) {
            const age = (now - pts[k].t) / LIFE;
            ctx.strokeStyle = `rgba(29,63,191,${0.5 * (1 - age)})`;
            ctx.lineWidth = 2.2 * (1 - age) + 0.3;
            ctx.beginPath(); ctx.moveTo(pts[k - 1].x, pts[k - 1].y); ctx.lineTo(pts[k].x, pts[k].y); ctx.stroke();
          }
        })();
      }
    } else { const c = document.getElementById("ink"); if (c) c.style.display = "none"; }

    if (!hasGsap) return;

    let lenis = null;
    if (typeof Lenis !== "undefined" && !reduced) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      if (typeof ScrollTrigger !== "undefined") lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    window.__lenis = lenis; // expose for doodle scroll-lock
    if (typeof ScrollTrigger !== "undefined") gsap.registerPlugin(ScrollTrigger);

    /* cursor */
    const cursor = document.getElementById("cursor");
    const curLabel = document.getElementById("cursorLabel");
    if (cursor && !reduced && !window.matchMedia("(hover: none)").matches) {
      const xTo = gsap.quickTo(cursor, "x", { duration: 0.16, ease: "power3" });
      const yTo = gsap.quickTo(cursor, "y", { duration: 0.16, ease: "power3" });
      addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
      document.querySelectorAll("[data-cursor]").forEach((el) => {
        el.addEventListener("mouseenter", () => { document.body.dataset.cursorMode = "view"; if (curLabel) curLabel.textContent = el.dataset.cursor; });
        el.addEventListener("mouseleave", () => (document.body.dataset.cursorMode = ""));
      });
    } else if (cursor) { cursor.style.display = "none"; }

    /* magnetic */
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      el.addEventListener("mousemove", (e) => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: "power3.out" }); });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.4)" }));
    });

    /* intro + reveals */
    gsap.from(".ph__top, .ph__title, .ph__summary, .ph__meta", { opacity: 0, y: 26, duration: 0.9, stagger: 0.08, ease: "power3.out" });
    if (typeof ScrollTrigger !== "undefined") {
      gsap.utils.toArray("[data-reveal]").forEach((el) => {
        gsap.from(el, { opacity: 0, y: 40, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });
      /* reading progress bar */
      const bar = document.getElementById("readbar");
      if (bar) gsap.to(bar, { width: "100%", ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });
    }

    /* anchors */
    document.querySelectorAll('a[href^="index.html#"], a[href^="#"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (!href.startsWith("#")) return;
      a.addEventListener("click", (e) => { const t = document.querySelector(href); if (!t) return; e.preventDefault(); if (lenis) lenis.scrollTo(t); else t.scrollIntoView({ behavior: "smooth" }); });
    });
  }
})();
