// The site's one script, after the Adesnik Lab's. Each part is a progressive
// enhancement: with JavaScript off, every page still shows all its content.

// The menu button on narrow screens. The menu also closes when a link is
// followed, on a tap outside it (#94) and on Escape, so it never stays in the way.
(function () {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", function () {
    setOpen(!nav.classList.contains("is-open"));
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  // pointerdown, not click: iOS Safari sends no click for a tap on plain text.
  document.addEventListener("pointerdown", function (event) {
    if (!nav.classList.contains("is-open")) return;
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    setOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || !nav.classList.contains("is-open")) return;
    setOpen(false);
    toggle.focus();
  });
})();

// Reveal-on-scroll. Elements tagged [data-reveal] start hidden in CSS (only
// with html.js and motion allowed) and fade in as they enter the window, with
// a small stagger so a row of them cascades.
(function () {
  const revealed = document.querySelectorAll("[data-reveal]");
  if (!revealed.length) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealed.forEach(function (element) {
      element.classList.add("is-visible");
    });
    return;
  }
  const observer = new IntersectionObserver(
    function (entries) {
      let order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.transitionDelay = Math.min(order++ * 70, 420) + "ms";
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealed.forEach(function (element) {
    observer.observe(element);
  });
})();

// Links to other sites open in a new tab, so the Lab's site stays open behind
// them. rel="noopener noreferrer" keeps the other site from reaching back into
// this tab or learning which page sent the visitor.
(function () {
  document.querySelectorAll("a[href]").forEach(function (link) {
    const external = /^https?:$/.test(link.protocol) && link.origin !== window.location.origin;
    if (external) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
  });
})();

// The sticky header shrinks after a small scroll, giving the page more room
// once the visitor is reading, while the menu stays in reach.
(function () {
  const header = document.querySelector("[data-header]");
  if (!header) return;
  let ticking = false;
  function update() {
    ticking = false;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
})();
