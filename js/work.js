/* ============================================================
   ALL PROJECTS — filtering, reveals, cursor, ink trail
   GSAP + ScrollTrigger + Lenis. Degrades gracefully.
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";

  /* ---------- ink-trail cursor (signature) ---------- */
  if (!reduced && !window.matchMedia("(hover: none)").matches) {
    const canvas = document.getElementById("ink");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      let pts = [];
      const resize = () => {
        canvas.width = innerWidth * devicePixelRatio;
        canvas.height = innerHeight * devicePixelRatio;
        ctx.scale(devicePixelRatio, devicePixelRatio);
      };
      resize();
      addEventListener("resize", resize);
      addEventListener("pointermove", (e) => pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }));
      const LIFE = 650;
      (function draw() {
        requestAnimationFrame(draw);
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        const now = performance.now();
        pts = pts.filter((p) => now - p.t < LIFE);
        ctx.lineCap = "round";
        for (let i = 1; i < pts.length; i++) {
          const age = (now - pts[i].t) / LIFE;
          ctx.strokeStyle = `rgba(29,63,191,${0.5 * (1 - age)})`;
          ctx.lineWidth = 2.2 * (1 - age) + 0.3;
          ctx.beginPath();
          ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
          ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        }
      })();
    }
  } else {
    const c = document.getElementById("ink");
    if (c) c.style.display = "none";
  }

  if (!hasGsap) { runFilters(null); return; }

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (typeof Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis; // expose for doodle scroll-lock
    if (typeof ScrollTrigger !== "undefined") lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  if (typeof ScrollTrigger !== "undefined") gsap.registerPlugin(ScrollTrigger);

  /* ---------- custom cursor ---------- */
  const cursor = document.getElementById("cursor");
  const curLabel = document.getElementById("cursorLabel");
  if (cursor && !reduced && !window.matchMedia("(hover: none)").matches) {
    const xTo = gsap.quickTo(cursor, "x", { duration: 0.16, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "y", { duration: 0.16, ease: "power3" });
    addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
    document.querySelectorAll("[data-cursor]").forEach((el) => {
      el.addEventListener("mouseenter", () => {
        document.body.dataset.cursorMode = "view";
        if (curLabel) curLabel.textContent = el.dataset.cursor === "open" ? "open ↗" : "view";
      });
      el.addEventListener("mouseleave", () => (document.body.dataset.cursorMode = ""));
    });
  } else if (cursor) { cursor.style.display = "none"; }

  /* ---------- magnetic ---------- */
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: "power3.out" });
    });
    el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.4)" }));
  });

  /* ---------- header intro ---------- */
  gsap.from(".phead__tag, .phead__title, .phead__sub, .filters", {
    opacity: 0, y: 24, duration: 0.9, stagger: 0.08, ease: "power3.out",
  });

  /* ---------- reveal cards on scroll ---------- */
  if (typeof ScrollTrigger !== "undefined") {
    gsap.utils.toArray(".gal").forEach((card, i) => {
      gsap.from(card, {
        opacity: 0, y: 60, duration: 0.7, ease: "power3.out",
        scrollTrigger: { trigger: card, start: "top 92%" },
        clearProps: "opacity,transform",
        delay: (i % 3) * 0.05,
      });
    });
    gsap.from(".work-cta", { opacity: 0, y: 40, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".work-cta", start: "top 92%" } });
  }

  runFilters(gsap);

  /* ---------- anchors via Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id === "#top" || id === "#") return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -80 }); else t.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ============ FILTERING ============ */
  function runFilters(g) {
    const buttons = document.querySelectorAll(".filter");
    const cards = Array.from(document.querySelectorAll(".gal"));
    const empty = document.getElementById("wallEmpty");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        buttons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const f = btn.dataset.filter;
        let shown = 0;

        cards.forEach((card) => {
          const match = f === "all" || card.dataset.cat === f;
          card.classList.toggle("is-hidden", !match);
          if (match) shown++;
        });
        if (empty) empty.classList.toggle("is-on", shown === 0);

        if (g && typeof ScrollTrigger !== "undefined") {
          const visible = cards.filter((c) => !c.classList.contains("is-hidden"));
          g.fromTo(visible, { opacity: 0, y: 24, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.04, ease: "power2.out", clearProps: "transform" });
          ScrollTrigger.refresh();
        }
      });
    });
  }
})();
