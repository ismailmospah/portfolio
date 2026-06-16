/* ============================================================
   "Lo-fi → Hi-fi" — interactions
   GSAP + ScrollTrigger + Draggable + Lenis + ink-trail cursor
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";

  startClock();

  // No GSAP or reduced motion → hide the preloader, site stays fully usable.
  if (!hasGsap || reduced) {
    const pre = document.getElementById("preloader");
    if (pre) pre.style.display = "none";
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin);

  // normalize every sketch path so dasharray/dashoffset of 1 = full length
  document
    .querySelectorAll(".circle-sketch__path, .arrow__path, .stat__ring-path, .diamond__path, #scribblePath")
    .forEach((p) => p.setAttribute("pathLength", "1"));

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis; // expose for doodle scroll-lock
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- custom cursor ---------- */
  const cursor = document.getElementById("cursor");
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.16, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.16, ease: "power3" });
  window.addEventListener("pointermove", (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
  });
  document.querySelectorAll("[data-cursor='view']").forEach((el) => {
    el.addEventListener("mouseenter", () => (document.body.dataset.cursorMode = "view"));
    el.addEventListener("mouseleave", () => (document.body.dataset.cursorMode = ""));
  });

  /* ---------- ink trail: the cursor draws on the paper ---------- */
  (function inkTrail() {
    if (window.matchMedia("(hover: none)").matches) return;
    const canvas = document.getElementById("ink");
    const ctx = canvas.getContext("2d");
    let pts = [];

    function resize() {
      canvas.width = window.innerWidth * devicePixelRatio;
      canvas.height = window.innerHeight * devicePixelRatio;
      ctx.scale(devicePixelRatio, devicePixelRatio);
    }
    resize();
    window.addEventListener("resize", resize);

    window.addEventListener("pointermove", (e) => {
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    });

    const LIFE = 700; // ms before a stroke segment fades away

    (function draw() {
      requestAnimationFrame(draw);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const now = performance.now();
      pts = pts.filter((p) => now - p.t < LIFE);
      if (pts.length < 2) return;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < pts.length; i++) {
        const age = (now - pts[i].t) / LIFE;
        ctx.strokeStyle = `rgba(29, 63, 191, ${0.5 * (1 - age)})`;
        ctx.lineWidth = 2.2 * (1 - age) + 0.4;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    })();
  })();

  /* ---------- magnetic elements ---------- */
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - r.left - r.width / 2) * 0.3,
        y: (e.clientY - r.top - r.height / 2) * 0.3,
        duration: 0.4,
        ease: "power3.out",
      });
    });
    el.addEventListener("mouseleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
    });
  });

  /* ---------- draggable sticky notes ---------- */
  document.querySelectorAll("[data-sticky]").forEach((el) => {
    Draggable.create(el, {
      type: "x,y",
      inertia: true,
      edgeResistance: 0.75,
      bounds: document.body,
      onDragStart() {
        gsap.to(el, { scale: 1.08, rotation: "+=3", duration: 0.2 });
      },
      onDragEnd() {
        gsap.to(el, { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" });
      },
    });
  });

  /* ---------- preloader : scribble draws in, then intro ---------- */
  const pct = document.getElementById("prePct");
  const status = document.getElementById("preStatus");
  const statuses = ["sharpening pencils…", "sketching wireframes…", "inking lines…", "adding sticky notes…", "done ✓"];
  const progress = { v: 0 };

  gsap.set("#scribblePath", { strokeDashoffset: 1 });

  const intro = gsap.timeline();
  intro
    .to(progress, {
      v: 100,
      duration: 1.5,
      ease: "power2.inOut",
      onUpdate() {
        const v = Math.round(progress.v);
        pct.textContent = v + "%";
        gsap.set("#scribblePath", { strokeDashoffset: 1 - progress.v / 100 });
        status.textContent = statuses[Math.min(Math.floor(v / 22), statuses.length - 1)];
      },
    })
    .to("#preloader", {
      autoAlpha: 0,
      duration: 0.55,
      ease: "power2.inOut",
      onComplete() {
        document.getElementById("preloader").style.display = "none";
      },
    })
    .from(".hero__line .hero__word", {
      yPercent: 115,
      duration: 1.05,
      stagger: 0.12,
      ease: "power4.out",
    }, "-=0.25")
    .to(".circle-sketch__path", {
      strokeDashoffset: 0,
      duration: 0.9,
      ease: "power2.inOut",
    }, "-=0.45")
    .from(["#heroHello", "#heroRole", ".hero__actions", "#heroHint"], {
      opacity: 0,
      y: 22,
      duration: 0.7,
      stagger: 0.07,
      ease: "power3.out",
    }, "-=0.6")
    .to(".hero .hl__bg", { scaleX: 1, duration: 0.55, ease: "power3.inOut" }, "-=0.45")
    .from(".sticky", {
      scale: 0,
      rotation: "-=20",
      duration: 0.7,
      stagger: 0.1,
      ease: "back.out(1.8)",
    }, "-=0.5")
    .from([".note--a", ".note--b"], { opacity: 0, y: 10, duration: 0.5, stagger: 0.15 }, "-=0.4")
    .to(".arrow__path", { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" }, "-=0.4")
    .from(".nav", { opacity: 0, y: -14, duration: 0.6, ease: "power3.out" }, "-=0.8");

  gsap.set([".circle-sketch__path", ".arrow__path"], { strokeDashoffset: 1 });

  /* ---------- fidelity meter ---------- */
  const fill = document.getElementById("fidelityFill");
  const stage = document.getElementById("fidelityStage");
  const stages = [
    [0, "lo-fi sketch"],
    [0.25, "wireframe"],
    [0.5, "mockup"],
    [0.72, "prototype"],
    [0.9, "shipped ✓"],
  ];
  ScrollTrigger.create({
    start: 0,
    end: () => document.documentElement.scrollHeight - window.innerHeight,
    onUpdate(self) {
      fill.style.width = Math.round(self.progress * 100) + "%";
      let label = stages[0][1];
      for (const [at, name] of stages) if (self.progress >= at) label = name;
      stage.textContent = label;
    },
  });

  /* ---------- marquee ---------- */
  gsap.to("#marqueeTrack", { xPercent: -50, duration: 26, ease: "none", repeat: -1 });

  /* ---------- section titles ---------- */
  document.querySelectorAll(".section__title").forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      y: 50,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%" },
    });
  });

  /* ---------- about: statement fade + highlighter sweeps ---------- */
  const statement = document.getElementById("aboutStatement");
  if (statement) {
    gsap.from(statement, {
      opacity: 0,
      y: 40,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: statement, start: "top 82%" },
    });
    gsap.to(".about .hl__bg", {
      scaleX: 1,
      duration: 0.7,
      stagger: 0.35,
      ease: "power3.inOut",
      scrollTrigger: { trigger: statement, start: "top 70%" },
    });
  }

  /* ---------- stats: counters + hand-drawn rings ---------- */
  gsap.set(".stat__ring-path", { strokeDashoffset: 1 });
  document.querySelectorAll(".about__stats li").forEach((li, i) => {
    const count = li.querySelector(".count");
    const target = +count.dataset.count;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: li,
      start: "top 86%",
      once: true,
      onEnter() {
        gsap.to(o, {
          v: target,
          duration: 1.4,
          delay: i * 0.12,
          ease: "power3.out",
          onUpdate: () => (count.textContent = Math.round(o.v)),
        });
        gsap.to(li.querySelector(".stat__ring-path"), {
          strokeDashoffset: 0,
          duration: 1,
          delay: i * 0.12,
          ease: "power2.inOut",
        });
      },
    });
  });

  /* ---------- case cards: tossed onto the desk ---------- */
  document.querySelectorAll(".card").forEach((card, i) => {
    gsap.from(card, {
      opacity: 0,
      y: 90,
      rotation: i % 2 ? 6 : -6,
      duration: 0.95,
      delay: i * 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: ".work__grid", start: "top 80%" },
      clearProps: "rotation,transform",
    });
  });

  /* ---------- archive: floating image peek follows the cursor ---------- */
  (function archivePeek() {
    const peek = document.getElementById("peek");
    const peekImg = document.getElementById("peekImg");
    if (!peek || window.matchMedia("(hover: none)").matches) return;

    const px = gsap.quickTo(peek, "x", { duration: 0.35, ease: "power3" });
    const py = gsap.quickTo(peek, "y", { duration: 0.35, ease: "power3" });

    document.querySelectorAll(".archive__list a[data-img]").forEach((row) => {
      row.addEventListener("mouseenter", () => {
        peekImg.src = row.dataset.img;
        gsap.to(peek, {
          opacity: 1,
          scale: 1,
          rotation: gsap.utils.random(-4, 4),
          duration: 0.35,
          ease: "back.out(1.6)",
        });
      });
      row.addEventListener("mouseleave", () => {
        gsap.to(peek, { opacity: 0, scale: 0.85, duration: 0.25, ease: "power2.in" });
      });
    });

    window.addEventListener("pointermove", (e) => {
      // offset so the photo floats beside the cursor, not under it
      px(e.clientX + 28);
      py(e.clientY - peek.offsetHeight / 2);
    });
  })();

  /* ---------- archive rows ---------- */
  gsap.from(".archive__list li", {
    opacity: 0,
    x: -30,
    duration: 0.55,
    stagger: 0.05,
    ease: "power3.out",
    scrollTrigger: { trigger: ".archive", start: "top 82%" },
  });

  /* ---------- process: the double diamond draws itself on scrub ---------- */
  gsap.set(".diamond__path", { strokeDashoffset: 1 });
  gsap.to(".diamond__path", {
    strokeDashoffset: 0,
    ease: "none",
    scrollTrigger: {
      trigger: ".diamond-wrap",
      start: "top 85%",
      end: "top 30%",
      scrub: 0.6,
    },
  });
  gsap.from(".diamond__dot, .diamond__txt, .diamond__cap", {
    opacity: 0,
    duration: 0.5,
    stagger: 0.08,
    scrollTrigger: { trigger: ".diamond-wrap", start: "top 45%" },
  });
  gsap.from(".step", {
    opacity: 0,
    y: 36,
    duration: 0.6,
    stagger: 0.08,
    ease: "power3.out",
    scrollTrigger: { trigger: ".steps", start: "top 84%" },
  });

  /* ---------- experience rows ---------- */
  gsap.from(".exp__list li", {
    opacity: 0,
    y: 36,
    duration: 0.65,
    stagger: 0.09,
    ease: "power3.out",
    scrollTrigger: { trigger: ".exp__list", start: "top 82%" },
  });

  /* ---------- contact panel: ships in ---------- */
  gsap.from(".contact__panel", {
    opacity: 0,
    y: 80,
    scale: 0.96,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".contact", start: "top 75%" },
  });

  /* ---------- anchors through Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -10 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

})();

function startClock() {
  const el = document.getElementById("cairoTime");
  if (!el) return;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
  });
  const update = () => (el.textContent = fmt.format(new Date()));
  update();
  setInterval(update, 30000);
}
