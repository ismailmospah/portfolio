/* ============================================================
   Ismail Mospah — interactions & scroll choreography
   GSAP + ScrollTrigger + SplitText + Lenis
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";

  // If GSAP failed to load or motion is reduced: kill the preloader,
  // show everything, keep the site fully usable.
  if (!hasGsap || reduced) {
    const pre = document.getElementById("preloader");
    if (pre) pre.style.display = "none";
    document.querySelectorAll(".mp-cursor").forEach((c) => (c.style.opacity = 1));
    startClocks();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- Lenis smooth scroll ---------- */
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- custom cursor : canvas inspector ---------- */
  const cursor = document.getElementById("cursor");
  const coords = document.getElementById("cursorCoords");
  const xTo = gsap.quickTo(cursor, "x", { duration: 0.18, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.18, ease: "power3" });

  window.addEventListener("pointermove", (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    coords.textContent = `x:${e.clientX} · y:${e.clientY}`;
  });

  document.querySelectorAll("[data-cursor='view']").forEach((el) => {
    el.addEventListener("mouseenter", () => (document.body.dataset.cursorMode = "view"));
    el.addEventListener("mouseleave", () => (document.body.dataset.cursorMode = ""));
  });

  /* ---------- magnetic elements ---------- */
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const strength = 0.35;
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - r.left - r.width / 2) * strength,
        y: (e.clientY - r.top - r.height / 2) * strength,
        duration: 0.4,
        ease: "power3.out",
      });
    });
    el.addEventListener("mouseleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
    });
  });

  /* ---------- preloader → hero intro ---------- */
  const pct = document.getElementById("preloaderPct");
  const status = document.getElementById("preloaderStatus");
  const statuses = [
    "loading canvas…",
    "fetching components…",
    "resolving auto-layout…",
    "syncing libraries…",
    "rendering frames…",
  ];
  const progress = { v: 0 };

  const intro = gsap.timeline();

  intro
    .to(progress, {
      v: 100,
      duration: 1.8,
      ease: "power2.inOut",
      onUpdate() {
        const v = Math.round(progress.v);
        pct.textContent = v + "%";
        document.getElementById("preloaderFill").style.width = v + "%";
        status.textContent = statuses[Math.min(Math.floor(v / 20), statuses.length - 1)];
      },
    })
    .to("#preloader", {
      yPercent: -100,
      duration: 0.8,
      ease: "power4.inOut",
      onComplete() {
        document.getElementById("preloader").style.display = "none";
      },
    })
    // selection box "draws" around the name
    .from("#heroSelection", { "--sel": 0, opacity: 0, duration: 0.01 }, "<0.3")
    .from(".hero__line", {
      yPercent: 110,
      duration: 1.1,
      stagger: 0.12,
      ease: "power4.out",
    }, "<")
    .from(["#heroRole", "#heroSub", ".hero__actions", ".hero__footer"], {
      opacity: 0,
      y: 24,
      duration: 0.8,
      stagger: 0.08,
      ease: "power3.out",
    }, "-=0.5")
    .from(".nav", { opacity: 0, y: -16, duration: 0.6, ease: "power3.out" }, "-=0.6")
    .add(animateSelectionDims, "-=0.8")
    .add(driftMultiplayerCursors, "-=0.4");

  /* selection box dimension label counts up to the real size */
  function animateSelectionDims() {
    const sel = document.getElementById("heroSelection");
    const dims = document.getElementById("heroDims");
    const r = sel.getBoundingClientRect();
    const o = { w: 0, h: 0 };
    gsap.to(o, {
      w: Math.round(r.width),
      h: Math.round(r.height),
      duration: 1,
      ease: "power3.out",
      onUpdate() {
        dims.textContent = `${Math.round(o.w)} × ${Math.round(o.h)}`;
      },
    });
  }

  /* drifting fake-multiplayer cursors in the hero */
  function driftMultiplayerCursors() {
    document.querySelectorAll(".mp-cursor").forEach((c, i) => {
      gsap.to(c, { opacity: 1, duration: 0.6, delay: i * 0.25 });
      gsap.to(c, {
        x: () => gsap.utils.random(-90, 90),
        y: () => gsap.utils.random(-60, 60),
        duration: () => gsap.utils.random(3, 5),
        ease: "sine.inOut",
        repeat: -1,
        repeatRefresh: true,
        yoyo: false,
        delay: i * 0.4,
      });
    });
  }

  /* ---------- marquee ---------- */
  gsap.to("#marqueeTrack", {
    xPercent: -50,
    duration: 22,
    ease: "none",
    repeat: -1,
  });

  /* ---------- split-text reveals (section titles + contact) ---------- */
  document.querySelectorAll("[data-split]").forEach((el) => {
    const split = new SplitText(el, { type: "lines", linesClass: "split-line" });
    gsap.set(split.lines, { overflow: "hidden", display: "block" });
    const inner = split.lines.map((line) => {
      const span = document.createElement("span");
      span.style.display = "block";
      span.innerHTML = line.innerHTML;
      line.innerHTML = "";
      line.appendChild(span);
      return span;
    });
    gsap.from(inner, {
      yPercent: 110,
      duration: 1,
      stagger: 0.1,
      ease: "power4.out",
      scrollTrigger: { trigger: el, start: "top 85%" },
    });
  });

  /* ---------- about statement: word-by-word color reveal ---------- */
  const statement = document.getElementById("aboutStatement");
  if (statement) {
    const split = new SplitText(statement, { type: "words", wordsClass: "w" });
    gsap.fromTo(
      split.words,
      { opacity: 0.15 },
      {
        opacity: 1,
        stagger: 0.04,
        ease: "none",
        scrollTrigger: {
          trigger: statement,
          start: "top 80%",
          end: "bottom 45%",
          scrub: true,
        },
      }
    );
  }

  /* ---------- counters ---------- */
  document.querySelectorAll(".count").forEach((el) => {
    const target = +el.dataset.count;
    const o = { v: 0 };
    gsap.to(o, {
      v: target,
      duration: 1.6,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
      onUpdate() {
        el.textContent = Math.round(o.v);
      },
    });
  });

  /* ---------- case cards: reveal + 3D tilt ---------- */
  document.querySelectorAll(".case").forEach((card) => {
    gsap.from(card, {
      opacity: 0,
      y: 80,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: { trigger: card, start: "top 85%" },
    });

    const visual = card.querySelector(".case__visual");
    card.addEventListener("mousemove", (e) => {
      const r = visual.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
      gsap.to(visual, {
        rotateX: rx,
        rotateY: ry,
        transformPerspective: 900,
        duration: 0.5,
        ease: "power2.out",
      });
    });
    card.addEventListener("mouseleave", () => {
      gsap.to(visual, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" });
    });
  });

  /* ---------- archive rows stagger in ---------- */
  gsap.from(".archive__list li", {
    opacity: 0,
    y: 30,
    duration: 0.6,
    stagger: 0.06,
    ease: "power3.out",
    scrollTrigger: { trigger: ".archive", start: "top 80%" },
  });

  /* ---------- process: pinned horizontal scroll ---------- */
  const track = document.getElementById("processTrack");
  const pin = document.getElementById("processPin");
  if (track && pin) {
    const getDistance = () => track.scrollWidth - window.innerWidth + 120;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 881px)", () => {
      const tween = gsap.to(track, {
        x: () => -getDistance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top 12%",
          end: () => "+=" + getDistance(),
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
      return () => tween.scrollTrigger && tween.scrollTrigger.kill();
    });
    // mobile: plain vertical stack, just fade the steps in
    mm.add("(max-width: 880px)", () => {
      gsap.set(track, { x: 0, width: "100%", flexDirection: "column" });
      gsap.utils.toArray(".step").forEach((s) => {
        gsap.from(s, {
          opacity: 0,
          y: 40,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: { trigger: s, start: "top 88%" },
        });
      });
    });
  }

  /* ---------- experience rows ---------- */
  gsap.from(".exp__row", {
    opacity: 0,
    y: 40,
    duration: 0.7,
    stagger: 0.1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".exp__list", start: "top 82%" },
  });

  /* ---------- anchor links through Lenis ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -20 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  startClocks();

  /* ---------- Cairo clock (hoisted — also used by the early-return path) ---------- */
  function startClocks() {
    const els = [document.getElementById("cairoTime"), document.getElementById("cairoTime2")];
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
    });
    const update = () => {
      const t = fmt.format(new Date());
      els.forEach((el) => el && (el.textContent = t));
    };
    update();
    setInterval(update, 30000);
  }
})();
