/* ============================================================
   NEBULA — main interactions
   Lenis · GSAP ScrollTrigger/SplitText · cursor · scroll-skew
   · liquid project distortion · counters · preloader
   ============================================================ */

(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined";
  const neb = window.__nebula || {};

  /* ---------- preloader ---------- */
  const pre = document.getElementById("pre");
  const preFill = document.getElementById("preFill");
  const preCount = document.getElementById("preCount");
  const preLabel = document.getElementById("preLabel");

  function startSite() {
    if (pre) pre.style.display = "none";
    document.documentElement.style.overflow = "";
    init();
  }

  if (!hasGsap || reduced || neb.fail) {
    // graceful: no preloader theatrics
    if (preCount) preCount.textContent = neb.count || "";
    startSite();
  } else {
    document.documentElement.style.overflow = "hidden";
    const o = { v: 0 };
    const total = neb.count || 18000;
    gsap.to(o, {
      v: 100,
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate() {
        const v = Math.round(o.v);
        if (preFill) preFill.style.width = v + "%";
        if (preCount) preCount.textContent = Math.round((o.v / 100) * total).toLocaleString();
        if (preLabel) preLabel.textContent = v < 60 ? "forming particles" : v < 95 ? "calibrating field" : "ready";
      },
      onComplete() {
        // particles assemble from scatter
        if (neb.reveal) gsap.to({ r: 0 }, { r: 1, duration: 1.4, ease: "power2.out", onUpdate() { neb.reveal(this.targets()[0].r); } });
        gsap.to(pre, { autoAlpha: 0, duration: 0.7, ease: "power2.inOut", onComplete: startSite });
      },
    });
  }

  /* ============ everything below runs after preload ============ */
  function init() {
    if (!hasGsap) { startClock(); return; }
    gsap.registerPlugin(ScrollTrigger, SplitText);

    /* ---------- Lenis smooth scroll ---------- */
    let lenis = null;
    if (typeof Lenis !== "undefined" && !reduced) {
      lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    /* ---------- custom cursor ---------- */
    const cur = document.getElementById("cur");
    const curTxt = document.getElementById("curTxt");
    if (cur && !reduced && !("ontouchstart" in window)) {
      const xTo = gsap.quickTo(cur, "x", { duration: 0.2, ease: "power3" });
      const yTo = gsap.quickTo(cur, "y", { duration: 0.2, ease: "power3" });
      window.addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
      document.querySelectorAll("[data-cursor]").forEach((el) => {
        el.addEventListener("mouseenter", () => {
          cur.classList.add("is-on");
          if (curTxt) curTxt.textContent = el.dataset.cursor;
        });
        el.addEventListener("mouseleave", () => cur.classList.remove("is-on"));
      });
    } else if (cur) { cur.style.display = "none"; }

    /* ---------- magnetic ---------- */
    document.querySelectorAll("[data-mag]").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.4, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: "power3.out" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.4)" }));
    });

    /* ---------- hero intro ---------- */
    gsap.to("[data-rise]", { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: "power3.out", delay: 0.1 });
    gsap.to(".nav", { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.3 });

    /* ---------- scroll-velocity skew on the whole main ---------- */
    if (lenis) {
      let skew = 0;
      const skewSetter = gsap.quickSetter("main", "skewY", "deg");
      const clamp = gsap.utils.clamp(-4, 4);
      lenis.on("scroll", (e) => {
        const v = clamp((e.velocity || 0) * 0.4);
        skewSetter(v);
        skew = v;
      });
      gsap.ticker.add(() => { skew += (0 - skew) * 0.1; if (Math.abs(skew) < 0.01) skewSetter(0); });
    }

    /* ---------- hero name fades as particles take the stage ---------- */
    if (neb.ready) {
      gsap.to("#heroName", {
        opacity: 0,
        scrollTrigger: { trigger: "#hero", start: "top top", end: "60% top", scrub: true },
      });
    }
    gsap.to(["#heroScroll", ".hero__hint"], {
      opacity: 0,
      scrollTrigger: { trigger: "#hero", start: "top top", end: "30% top", scrub: true },
    });

    /* ---------- about: word reveal + counters ---------- */
    const lead = document.querySelector("[data-words]");
    if (lead) {
      const sp = new SplitText(lead, { type: "words" });
      gsap.fromTo(sp.words, { opacity: 0.12 }, {
        opacity: 1, stagger: 0.03, ease: "none",
        scrollTrigger: { trigger: lead, start: "top 80%", end: "bottom 50%", scrub: true },
      });
    }
    document.querySelectorAll(".count").forEach((el) => {
      const target = +el.dataset.count, o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: "top 88%", once: true,
        onEnter: () => gsap.to(o, { v: target, duration: 1.5, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) }),
      });
    });

    /* ---------- section tags + titles ---------- */
    gsap.utils.toArray(".sec-tag, .work__title").forEach((el) => {
      gsap.from(el, { opacity: 0, y: 30, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
    });

    /* ---------- projects: reveal, 3D tilt, liquid distortion ---------- */
    const liquidMap = document.getElementById("liquidMap");
    document.querySelectorAll(".proj").forEach((proj, i) => {
      gsap.from(proj, {
        opacity: 0, y: 90, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: proj, start: "top 90%" },
      });
      const media = proj.querySelector(".proj__media");
      const img = proj.querySelector("img");

      proj.addEventListener("mousemove", (e) => {
        const r = proj.getBoundingClientRect();
        gsap.to(media, {
          rotateX: ((e.clientY - r.top) / r.height - 0.5) * -10,
          rotateY: ((e.clientX - r.left) / r.width - 0.5) * 12,
          transformPerspective: 1000, duration: 0.5, ease: "power2.out",
        });
      });
      proj.addEventListener("mouseenter", () => {
        gsap.to(img, { scale: 1.08, duration: 0.7, ease: "power3.out" });
        if (liquidMap && !reduced) {
          img.style.filter = "url(#liquid)";
          gsap.fromTo(liquidMap, { attr: { scale: 38 } }, { attr: { scale: 0 }, duration: 1.1, ease: "power2.out", onComplete: () => (img.style.filter = "none") });
        }
      });
      proj.addEventListener("mouseleave", () => {
        gsap.to(media, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "elastic.out(1,0.5)" });
        gsap.to(img, { scale: 1, duration: 0.7, ease: "power3.out" });
      });
    });

    /* ---------- archive + experience rows ---------- */
    gsap.utils.toArray(".arch__row").forEach((row) => {
      gsap.from(row, { opacity: 0, x: -30, duration: 0.6, ease: "power3.out", scrollTrigger: { trigger: row, start: "top 92%" } });
    });
    gsap.utils.toArray(".exp__list li").forEach((li) => {
      gsap.from(li, { opacity: 0, y: 30, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: li, start: "top 90%" } });
    });

    /* ---------- contact big lines ---------- */
    gsap.utils.toArray(".contact__big span").forEach((s) => {
      gsap.from(s, { opacity: 0, y: 60, duration: 0.9, ease: "power4.out", scrollTrigger: { trigger: ".contact", start: "top 70%" } });
    });

    /* ---------- anchors via Lenis ---------- */
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const t = document.querySelector(a.getAttribute("href"));
        if (!t) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(t, { offset: 0 }); else t.scrollIntoView({ behavior: "smooth" });
      });
    });

    startClock();
    ScrollTrigger.refresh();
  }

  /* ---------- Cairo clock (used in nav pulse title later if needed) ---------- */
  function startClock() {}
})();
