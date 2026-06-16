/* ============================================================
   THE MOSPAH GAZETTE — interactions
   Matter.js physics chips · GSAP ScrollTrigger/SplitText · Lenis
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";

  /* ---------- date in the masthead ---------- */
  (function date() {
    const el = document.getElementById("gzDate");
    if (!el) return;
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo", weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
    el.textContent = "CAIRO · " + fmt.format(new Date()).toUpperCase();
  })();

  /* ============ PHYSICS CHIPS (Matter.js) ============ */
  (function physics() {
    const box = document.getElementById("physics");
    if (!box || typeof Matter === "undefined" || reduced) {
      // fallback: lay the chips out as a static wrap
      if (box) {
        box.style.display = "flex";
        box.style.flexWrap = "wrap";
        box.style.gap = "10px";
        box.style.alignContent = "center";
        box.style.justifyContent = "center";
        box.style.padding = "20px";
        box.querySelectorAll(".chip").forEach((c) => { c.style.position = "relative"; c.style.cursor = "default"; c.style.opacity = 1; });
      }
      return;
    }

    const { Engine, Runner, World, Bodies, Body, Composite, Mouse, MouseConstraint, Events } = Matter;
    const chips = Array.from(box.querySelectorAll(".chip"));

    let engine, runner, world, mouseConstraint;
    const bodies = [];

    function build() {
      const rect = box.getBoundingClientRect();
      const W = rect.width, H = rect.height;
      if (W < 10 || H < 10) return;

      engine = Engine.create();
      engine.gravity.y = 1;
      world = engine.world;

      const wallOpts = { isStatic: true, render: { visible: false } };
      const t = 200; // thick walls placed outside the box
      Composite.add(world, [
        Bodies.rectangle(W / 2, H + t / 2, W + t * 2, t, wallOpts),      // floor
        Bodies.rectangle(W / 2, -t / 2, W + t * 2, t, wallOpts),          // ceiling
        Bodies.rectangle(-t / 2, H / 2, t, H + t * 2, wallOpts),          // left
        Bodies.rectangle(W + t / 2, H / 2, t, H + t * 2, wallOpts),       // right
      ]);

      chips.forEach((chip, i) => {
        const cw = chip.offsetWidth, ch = chip.offsetHeight;
        const x = 40 + Math.random() * (W - 80);
        const y = -100 - i * 60; // drop in staggered from above
        const body = Bodies.rectangle(x, y, cw, ch, {
          restitution: 0.55, friction: 0.08, frictionAir: 0.012,
          chamfer: { radius: ch / 2 },
        });
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.2);
        bodies.push({ chip, body, w: cw, h: ch });
        Composite.add(world, body);
      });

      // mouse drag
      const mouse = Mouse.create(box);
      mouse.pixelRatio = window.devicePixelRatio || 1;
      mouseConstraint = MouseConstraint.create(engine, {
        mouse, constraint: { stiffness: 0.2, render: { visible: false } },
      });
      Composite.add(world, mouseConstraint);
      // let the page still scroll when wheeling over the box
      mouse.element.removeEventListener("wheel", mouse.mousewheel);
      mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

      runner = Runner.create();
      Runner.run(runner, engine);

      // sync DOM chips to body transforms
      Events.on(engine, "afterUpdate", sync);
    }

    function sync() {
      for (const b of bodies) {
        const { x, y } = b.body.position;
        b.chip.style.transform =
          `translate(${x - b.w / 2}px, ${y - b.h / 2}px) rotate(${b.body.angle}rad)`;
      }
    }

    function destroy() {
      if (!engine) return;
      Events.off(engine, "afterUpdate", sync);
      if (runner) Runner.stop(runner);
      World.clear(world, false);
      Engine.clear(engine);
      bodies.length = 0;
      engine = null;
    }

    // build once it's actually on screen (so offsetWidth is correct)
    function boot() {
      build();
      if (engine) chips.forEach((c) => (c.style.opacity = 1));
    }
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { boot(); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(box);
    } else { boot(); }

    // rebuild on resize (debounced)
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (engine) { destroy(); build(); } }, 300);
    });
  })();

  /* ============ GSAP scroll choreography ============ */
  if (!hasGsap) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  let lenis = null;
  if (typeof Lenis !== "undefined" && !reduced) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* front headline lines */
  gsap.from(".front__headline .line", {
    yPercent: 115, duration: 1, stagger: 0.1, ease: "power4.out", delay: 0.15,
  });
  gsap.from([".kicker", ".front__dek", ".front__byline"], {
    opacity: 0, y: 18, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: 0.5,
  });

  /* ticker scroll */
  gsap.to("#tickerTrack", { xPercent: -50, duration: 24, ease: "none", repeat: -1 });

  /* generic rise-ins */
  gsap.utils.toArray("[data-rise]").forEach((el) => {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  /* counters */
  document.querySelectorAll(".count").forEach((el) => {
    const target = +el.dataset.count, o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 90%", once: true,
      onEnter: () => gsap.to(o, { v: target, duration: 1.5, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) }),
    });
  });

  /* story cards reveal */
  gsap.utils.toArray(".story-card, .class__grid a").forEach((el) => {
    gsap.from(el, {
      opacity: 0, y: 40, duration: 0.7, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%" },
    });
  });

  /* anchors via Lenis */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -10 }); else t.scrollIntoView({ behavior: "smooth" });
    });
  });
})();
