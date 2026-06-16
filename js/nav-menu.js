/* ============================================================
   MOBILE MENU — injects a burger + full-screen overlay.
   Clones the page's own .nav__links so it works on every
   sketchbook page. Locks scroll (works with Lenis) while open.
   ============================================================ */

(function () {
  const nav = document.getElementById("nav") || document.querySelector(".nav");
  if (!nav) return;
  const links = nav.querySelector(".nav__links");
  const cta = nav.querySelector(".nav__cta");

  /* burger button */
  const burger = document.createElement("button");
  burger.className = "nav__burger";
  burger.setAttribute("aria-label", "Open menu");
  burger.setAttribute("aria-expanded", "false");
  burger.innerHTML = "<span></span><span></span><span></span>";
  nav.appendChild(burger);

  /* overlay */
  const menu = document.createElement("nav");
  menu.className = "navmenu";
  menu.setAttribute("aria-label", "Mobile");

  let html = '<p class="navmenu__label mono">menu — ✎ portfolio</p>';
  const items = links ? Array.from(links.querySelectorAll("a")) : [];
  items.forEach((a, i) => {
    const n = String(i + 1).padStart(2, "0");
    html += `<a class="navmenu__link" href="${a.getAttribute("href")}"><i>${n}</i>${a.textContent.trim()}</a>`;
  });

  html += '<div class="navmenu__foot">';
  if (cta) {
    html += `<a class="navmenu__cta" href="${cta.getAttribute("href")}"><span class="dot"></span>${cta.textContent.trim()}</a>`;
  }
  html +=
    '<div class="navmenu__social mono">' +
    '<a href="mailto:ismailmospah@icloud.com">Email</a>' +
    '<a href="https://www.linkedin.com/in/ismail-mospah" target="_blank" rel="noopener">LinkedIn ↗</a>' +
    '<a href="https://www.instagram.com/ismail_mospah/" target="_blank" rel="noopener">Instagram ↗</a>' +
    "</div></div>";

  menu.innerHTML = html;
  document.body.appendChild(menu);

  const hasGsap = typeof gsap !== "undefined";
  const menuLinks = menu.querySelectorAll(".navmenu__link, .navmenu__foot");

  function lockScroll(on) {
    document.documentElement.style.overflow = on ? "hidden" : "";
    const l = window.__lenis;
    if (l) (on ? l.stop && l.stop() : l.start && l.start());
  }

  let open = false;
  function setOpen(v) {
    open = v;
    menu.classList.toggle("is-open", v);
    burger.classList.toggle("is-open", v);
    burger.setAttribute("aria-expanded", String(v));
    burger.setAttribute("aria-label", v ? "Close menu" : "Open menu");
    lockScroll(v);
    if (v && hasGsap) {
      gsap.fromTo(menuLinks, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power3.out", delay: 0.1 });
    }
  }

  burger.addEventListener("click", () => setOpen(!open));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && open) setOpen(false); });
  // close if resized back to desktop
  addEventListener("resize", () => { if (open && innerWidth > 760) setOpen(false); });
})();
