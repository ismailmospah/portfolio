/* ============================================================
   MospahOS — window manager, dock, boot, interactions
   GSAP + Draggable. Degrades gracefully without them.
   ============================================================ */

(function () {
  "use strict";

  const hasGsap = typeof gsap !== "undefined";
  if (hasGsap && typeof Draggable !== "undefined") gsap.registerPlugin(Draggable);

  /* ---------- live clock ---------- */
  (function clock() {
    const c = document.getElementById("osClock");
    const d = document.getElementById("osDate");
    const fmtT = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" });
    const fmtD = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "short", day: "numeric", month: "short" });
    const tick = () => {
      const now = new Date();
      if (c) c.textContent = fmtT.format(now);
      if (d) d.textContent = fmtD.format(now);
    };
    tick();
    setInterval(tick, 20000);
  })();

  /* ---------- boot sequence ---------- */
  const boot = document.getElementById("boot");
  const bootFill = document.getElementById("bootFill");
  const bootStatus = document.getElementById("bootStatus");
  const steps = ["starting up…", "mounting portfolio…", "loading projects…", "rendering desktop…", "ready ✓"];

  function finishBoot() {
    if (boot) boot.style.display = "none";
    openWindow("about", true); // greet with the About window
  }

  if (hasGsap && boot) {
    const p = { v: 0 };
    gsap.to(p, {
      v: 100,
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate() {
        const v = Math.round(p.v);
        if (bootFill) bootFill.style.width = v + "%";
        if (bootStatus) bootStatus.textContent = steps[Math.min(Math.floor(v / 20), steps.length - 1)];
      },
      onComplete() {
        gsap.to(boot, { autoAlpha: 0, duration: 0.5, onComplete: finishBoot });
      },
    });
  } else {
    // no GSAP: just reveal everything
    finishBoot();
  }

  /* ---------- window manager ---------- */
  let zTop = 100;
  const openSet = new Set();

  function winEl(app) { return document.getElementById("win-" + app); }
  function dockApp(app) { return document.querySelector('.dock__app[data-open="' + app + '"]'); }

  function bringToFront(win) {
    zTop += 1;
    win.style.zIndex = zTop;
  }

  function openWindow(app, instant) {
    const win = winEl(app);
    if (!win) return;
    win.classList.add("is-open");
    bringToFront(win);
    const da = dockApp(app);
    if (da) da.classList.add("is-running");
    openSet.add(app);

    if (hasGsap && !instant) {
      gsap.fromTo(
        win,
        { autoAlpha: 0, scale: 0.9, y: 14 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.5, ease: "back.out(1.5)", clearProps: "scale" }
      );
    } else if (hasGsap) {
      gsap.fromTo(win, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "power3.out", clearProps: "scale" });
    } else {
      win.style.visibility = "visible";
      win.style.opacity = "1";
      win.style.transform = "none";
    }
  }

  function closeWindow(app) {
    const win = winEl(app);
    if (!win) return;
    const done = () => { win.classList.remove("is-open"); win.classList.remove("is-max"); };
    if (hasGsap) {
      gsap.to(win, { autoAlpha: 0, scale: 0.92, duration: 0.28, ease: "power2.in", onComplete: done });
    } else { win.style.visibility = "hidden"; done(); }
    const da = dockApp(app);
    if (da) da.classList.remove("is-running");
    openSet.delete(app);
  }

  function minimizeWindow(app) {
    const win = winEl(app);
    const da = dockApp(app);
    if (!win) return;
    if (hasGsap && da) {
      const wr = win.getBoundingClientRect();
      const dr = da.getBoundingClientRect();
      gsap.to(win, {
        x: "+=" + (dr.left + dr.width / 2 - (wr.left + wr.width / 2)),
        y: "+=" + (dr.top - wr.top),
        scale: 0.12, autoAlpha: 0, duration: 0.42, ease: "power2.in",
        onComplete() { win.classList.remove("is-open"); gsap.set(win, { x: 0, y: 0, scale: 1 }); },
      });
    } else { closeWindow(app); }
  }

  function toggleZoom(app) {
    const win = winEl(app);
    if (!win || !hasGsap) return;
    bringToFront(win);
    if (win.classList.contains("is-max")) {
      win.classList.remove("is-max");
      gsap.to(win, { width: win._restoreW || win.offsetWidth, x: win._restoreX || 0, y: win._restoreY || 0, top: win._restoreTop, left: win._restoreLeft, duration: 0.4, ease: "power3.inOut" });
    } else {
      const t = gsap.getProperty(win, "x");
      win._restoreW = win.style.width;
      win._restoreX = t;
      win._restoreY = gsap.getProperty(win, "y");
      win._restoreTop = win.style.top;
      win._restoreLeft = win.style.left;
      win.classList.add("is-max");
      gsap.to(win, {
        width: Math.min(window.innerWidth - 40, 1100),
        x: 0, y: 0,
        top: 44, left: Math.max(20, (window.innerWidth - Math.min(window.innerWidth - 40, 1100)) / 2),
        duration: 0.4, ease: "power3.inOut",
      });
    }
  }

  function toggleWindow(app) {
    if (openSet.has(app) && winEl(app).classList.contains("is-open")) {
      const win = winEl(app);
      // already open → just focus, or minimize if already on top
      if (parseInt(win.style.zIndex, 10) === zTop) minimizeWindow(app);
      else bringToFront(win);
    } else {
      openWindow(app);
    }
  }

  /* ---------- wire up all open triggers (dock, menubar, desktop) ---------- */
  document.querySelectorAll("[data-open]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      toggleWindow(btn.dataset.open);
    });
  });

  /* ---------- traffic-light buttons + focus + drag per window ---------- */
  document.querySelectorAll(".window").forEach((win) => {
    const app = win.dataset.app;
    win.addEventListener("mousedown", () => bringToFront(win));

    const close = win.querySelector(".t-close");
    const min = win.querySelector(".t-min");
    const zoom = win.querySelector(".t-zoom");
    if (close) close.addEventListener("click", (e) => { e.stopPropagation(); closeWindow(app); });
    if (min) min.addEventListener("click", (e) => { e.stopPropagation(); minimizeWindow(app); });
    if (zoom) zoom.addEventListener("click", (e) => { e.stopPropagation(); toggleZoom(app); });

    if (hasGsap && typeof Draggable !== "undefined") {
      Draggable.create(win, {
        type: "x,y",
        trigger: win.querySelector(".window__bar"),
        bounds: { minX: -window.innerWidth * 0.35, maxX: window.innerWidth * 0.5, minY: 0, maxY: window.innerHeight - 80 },
        edgeResistance: 0.8,
        onPress() { bringToFront(win); },
      });
    }
  });

  /* ---------- finder filter tabs ---------- */
  const finderTabs = document.querySelectorAll(".finder__tab");
  const files = document.querySelectorAll(".finder__main .file");
  const finderCount = document.getElementById("finderCount");
  finderTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      finderTabs.forEach((t) => t.classList.remove("is-active"));
      tab.classList.add("is-active");
      const f = tab.dataset.filter;
      let shown = 0;
      files.forEach((file) => {
        const match = f === "all" || file.dataset.cat === f;
        file.classList.toggle("is-hidden", !match);
        if (match) shown++;
      });
      if (finderCount) finderCount.textContent = shown + (shown === 1 ? " item" : " items");
      if (hasGsap) {
        gsap.fromTo(
          ".finder__main .file:not(.is-hidden)",
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.03, ease: "power2.out" }
        );
      }
    });
  });
  // open project files in a new tab without the parent <a> drag interfering
  files.forEach((f) => f.addEventListener("click", (e) => e.stopPropagation()));

  /* ---------- counters (run when About opens) ---------- */
  let counted = false;
  function runCounters() {
    if (counted || !hasGsap) return;
    counted = true;
    document.querySelectorAll(".count").forEach((el) => {
      const target = +el.dataset.count;
      const o = { v: 0 };
      gsap.to(o, { v: target, duration: 1.4, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
    });
  }
  const aboutBtn = () => runCounters();
  document.querySelectorAll('[data-open="about"]').forEach((b) => b.addEventListener("click", aboutBtn));
  // also fire shortly after boot auto-opens About
  setTimeout(runCounters, 2400);

  /* ---------- dock magnification + tooltip ---------- */
  const dock = document.getElementById("dock");
  const apps = dock ? Array.from(dock.querySelectorAll(".dock__app")) : [];
  const tip = document.getElementById("tip");

  if (dock && hasGsap && !("ontouchstart" in window)) {
    dock.addEventListener("mousemove", (e) => {
      apps.forEach((app) => {
        const r = app.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const dist = Math.abs(e.clientX - center);
        const scale = Math.max(1, 1.55 - dist / 150);
        gsap.to(app, { scale, y: -(scale - 1) * 22, duration: 0.2, ease: "power2.out" });
      });
    });
    dock.addEventListener("mouseleave", () => {
      gsap.to(apps, { scale: 1, y: 0, duration: 0.35, ease: "power2.out" });
    });
  }

  // tooltips
  apps.forEach((app) => {
    app.addEventListener("mouseenter", () => {
      if (!tip || !app.dataset.tip) return;
      tip.textContent = app.dataset.tip;
      const r = app.getBoundingClientRect();
      tip.style.left = r.left + r.width / 2 + "px";
      tip.style.top = r.top - 30 + "px";
      tip.classList.add("is-on");
    });
    app.addEventListener("mouseleave", () => tip && tip.classList.remove("is-on"));
  });

  /* ---------- bounce the dock icon on launch ---------- */
  document.querySelectorAll(".dock__app[data-open]").forEach((app) => {
    app.addEventListener("click", () => {
      if (!hasGsap) return;
      gsap.fromTo(app, { y: 0 }, { y: -18, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
    });
  });
})();
