// Patryk Zychowicz — portfolio
// Theme toggle · scroll reveal · nav hide-on-scroll · obfuscated mailto ·
// liquid-glass enablement. No dependencies.

(function () {
  "use strict";

  /* ── Theme toggle ─────────────────────────────────────────────────────────
     Same contract as the MGT apps: one data-theme attribute flip on <html>,
     preference persisted per device, OS preference respected until the user
     chooses explicitly (the no-flash resolver lives inline in index.html). */
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");

  toggle.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("pz-theme", next); } catch (e) {}
  });

  /* ── Scroll reveal ────────────────────────────────────────────────────────
     IntersectionObserver only — no scroll listeners. Elements get .in once
     and stay revealed. Reduced-motion users see everything immediately
     via the CSS media query, so this is purely additive. */
  var revealed = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealed.forEach(function (el) { io.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add("in"); });
  }

  /* ── Nav hide-on-scroll ───────────────────────────────────────────────────
     The floating pill tucks away while scrolling down, returns on scroll up.
     rAF-throttled so the scroll handler does near-zero work per frame. */
  var nav = document.querySelector(".nav");
  var lastY = window.scrollY;
  var ticking = false;

  window.addEventListener(
    "scroll",
    function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (y > lastY && y > 160) nav.classList.add("hidden");
        else nav.classList.remove("hidden");
        lastY = y;
        ticking = false;
      });
    },
    { passive: true }
  );

  /* ── Obfuscated mailto ────────────────────────────────────────────────────
     The address never appears assembled in the page source; it is joined
     from parts here at click time to keep scraper bots away. */
  var emailBtn = document.getElementById("email-btn");
  emailBtn.addEventListener("click", function () {
    var user = ["pz", "zychowicz"].join(".");
    var host = ["gmail", "com"].join(".");
    window.location.href = "mailto:" + user + "@" + host;
  });

  /* ── Screenshot galleries + lightbox ──────────────────────────────────────
     Each .gallery has a main shot (a <button>) and a .thumbs strip. Thumbs
     swap the main image; clicking the main shot opens the lightbox, which
     navigates the same item list. Light/dark variants follow the site theme. */
  var lightbox = document.getElementById("lightbox");
  var lbImg = lightbox.querySelector("img");
  var lbCaption = lightbox.querySelector("figcaption");
  var lbState = { items: [], index: 0, opener: null };

  function themedSrc(item) {
    return root.dataset.theme === "dark" ? item.dark : item.light;
  }

  function lbShow(i, dir) {
    lbState.index = (i + lbState.items.length) % lbState.items.length;
    var item = lbState.items[lbState.index];
    lbImg.src = themedSrc(item);
    lbImg.alt = item.alt;
    lbCaption.textContent = item.label;
    // soft slide-in matching the browse direction
    lbImg.classList.remove("slide-from-right", "slide-from-left");
    if (dir) {
      void lbImg.offsetWidth; // restart the animation
      lbImg.classList.add(dir > 0 ? "slide-from-right" : "slide-from-left");
    }
  }

  var lbHideTimer = null;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function lbOpen(items, index, opener) {
    lbState.items = items;
    lbState.opener = opener;
    lbShow(index);
    clearTimeout(lbHideTimer);
    lightbox.hidden = false;
    void lightbox.offsetWidth; // let the hidden->flex switch land, then transition
    lightbox.classList.add("is-open");
    document.body.classList.add("lb-open");
    lightbox.querySelector(".lb-close").focus();
  }

  function lbClose() {
    lightbox.classList.remove("is-open");
    document.body.classList.remove("lb-open");
    if (lbState.opener) lbState.opener.focus();
    var finish = function () {
      lightbox.hidden = true;
      lbImg.src = "";
    };
    if (reducedMotion.matches) finish();
    else lbHideTimer = setTimeout(finish, 380); // matches the opacity transition
  }

  lightbox.querySelector(".lb-close").addEventListener("click", lbClose);
  lightbox.querySelector(".lb-prev").addEventListener("click", function () { lbShow(lbState.index - 1, -1); });
  lightbox.querySelector(".lb-next").addEventListener("click", function () { lbShow(lbState.index + 1, 1); });
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox || e.target.tagName === "FIGURE") lbClose();
  });
  document.addEventListener("keydown", function (e) {
    if (lightbox.hidden) return;
    if (e.key === "Escape") lbClose();
    else if (e.key === "ArrowLeft") lbShow(lbState.index - 1, -1);
    else if (e.key === "ArrowRight") lbShow(lbState.index + 1, 1);
  });

  document.querySelectorAll(".gallery").forEach(function (gallery) {
    var main = gallery.querySelector(".gallery-main");
    var mainLight = main.querySelector("img.light-only");
    var mainDark = main.querySelector("img.dark-only");
    var strip = gallery.querySelector(".thumbs");
    var capLabel = gallery.querySelector(".cap-label");
    var capCount = gallery.querySelector(".cap-count");
    var thumbs = [].slice.call(gallery.querySelectorAll(".thumb"));
    var items = thumbs.map(function (t) {
      return { light: t.dataset.light, dark: t.dataset.dark, alt: t.dataset.alt, label: t.dataset.label };
    });
    var current = 0;

    // A short, wide picture leaves room beside the copy: the slide's own
    // description goes there, under its caption, and the strip takes the rest.
    // Never on a slide where it would make the card taller. Hidden from a screen
    // reader, which has the same words as the picture's alt. Only in a gallery with
    // a link under it: without one, the strip alone fills the column.
    var desc = document.createElement("p");
    desc.className = "gallery-desc";
    desc.setAttribute("aria-hidden", "true");
    desc.hidden = true;
    gallery.querySelector(".gallery-caption").after(desc);
    function describe() {
      if (!gallery.querySelector(".project-links")) return;
      desc.hidden = true;
      var before = gallery.offsetHeight;
      desc.textContent = items[current].alt.replace(/\.?$/, ".");
      desc.hidden = false;
      if (gallery.offsetHeight > before) desc.hidden = true;
    }

    // edge fades only where there is more strip to scroll to
    function updateFades() {
      strip.classList.toggle("at-start", strip.scrollLeft < 10);
      strip.classList.toggle("at-end", strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 10);
    }
    strip.addEventListener("scroll", updateFades, { passive: true });
    window.addEventListener("resize", updateFades);
    updateFades();

    function select(i) {
      current = i;
      mainLight.src = items[i].light;
      mainDark.src = items[i].dark;
      mainLight.alt = items[i].alt;
      mainDark.alt = items[i].alt;
      capLabel.textContent = items[i].label;
      capCount.textContent = (i + 1) + " / " + items.length;
      thumbs.forEach(function (t, j) { t.classList.toggle("is-active", j === i); });
      describe();
      thumbs[i].scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
    // The room changes with the picture's height, once it has loaded, and the width.
    if (window.ResizeObserver) new ResizeObserver(describe).observe(main);
    else window.addEventListener("resize", describe);

    thumbs.forEach(function (thumb, i) {
      thumb.addEventListener("click", function () { select(i); });
    });

    main.addEventListener("click", function () {
      lbOpen(items, current, main);
    });
  });

  /* ── Highlights carousel ──────────────────────────────────────────────────
     The track is a horizontal scroll-snap list, so swiping works without
     this. Here: ‹ › step one card, the count and progress bar follow the
     card in view (read from scrollLeft, so a swipe updates them too), and
     ←/→ step while the track has focus. The room a short highlight leaves
     under it lists the highlights that come next, as many as fit, each a
     button to its card. */
  document.querySelectorAll(".hl").forEach(function (hl) {
    var track = hl.querySelector(".hl-track");
    var slides = [].slice.call(hl.querySelectorAll(".hl-slide"));
    var prev = hl.querySelector(".hl-prev");
    var next = hl.querySelector(".hl-next");
    var count = hl.querySelector(".hl-count");
    var bar = hl.querySelector(".hl-progress");
    var n = slides.length;
    var shown = -1;
    var targetLeft = null; // while ‹ › scrolls, intermediate positions don't repaint

    function indexInView() {
      var step = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;
      return Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / (step || 1))));
    }

    function paint(i) {
      if (i === shown) return;
      shown = i;
      count.textContent = (i + 1) + " / " + n;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
      bar.style.setProperty("--hl-p", ((i + 1) / n).toFixed(4));
      slides.forEach(function (s, j) {
        s.setAttribute("aria-hidden", j === i ? "false" : "true");
        s.inert = j !== i; // the rows of a card out of view take no Tab stop
      });
    }

    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      targetLeft = slides[i].offsetLeft - slides[0].offsetLeft;
      track.scrollTo({ left: targetLeft, behavior: reducedMotion.matches ? "auto" : "smooth" });
      paint(i);
    }

    // Measured with every list empty: the card is as tall as the tallest text or
    // the gallery beside it, whichever is more, and the lists never add to that.
    var ROW = 34;
    var RULE = 21; // the list's margin, border and padding
    var titles = slides.map(function (s) { return s.querySelector(".hl-title").textContent; });
    var lists = slides.map(function (s) {
      var ol = document.createElement("ol");
      ol.className = "hl-next-list";
      ol.setAttribute("aria-label", "Next highlights");
      s.appendChild(ol);
      return ol;
    });
    function fillLists() {
      lists.forEach(function (ol) { ol.hidden = true; });
      var room = track.clientHeight;
      var fits = slides.map(function (s) {
        var p = s.querySelector("p");
        var text = p.getBoundingClientRect().bottom - s.getBoundingClientRect().top;
        return Math.max(0, Math.floor((room - text - RULE) / ROW));
      });
      lists.forEach(function (ol, i) {
        ol.textContent = "";
        for (var k = 1; k <= Math.min(fits[i], n - 1); k++) {
          (function (to) {
            var li = document.createElement("li");
            var b = document.createElement("button");
            b.type = "button";
            b.innerHTML = '<span class="hl-n"></span><span class="hl-t"></span>' +
              '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';
            b.querySelector(".hl-n").textContent = to + 1;
            b.querySelector(".hl-t").textContent = titles[to];
            b.addEventListener("click", function (e) {
              go(to);
              // detail 0 is a key's press: its button has just left the view
              if (e.detail === 0) track.focus({ preventScroll: true });
            });
            li.appendChild(b);
            ol.appendChild(li);
          })((i + k) % n); // the last cards lead back to the first
        }
        ol.hidden = fits[i] < 1;
      });
      // Whatever the sums said, a list that made the card taller loses rows.
      while (track.clientHeight > room + 1) {
        var most = lists.reduce(function (m, ol) { return !ol.hidden && ol.children.length > m.children.length ? ol : m; }, document.createElement("ol"));
        if (!most.lastChild) break;
        most.removeChild(most.lastChild);
        if (!most.lastChild) most.hidden = true;
      }
    }
    fillLists();
    // The card's height follows the gallery's, which changes with the picture shown.
    var last = track.clientWidth + "x" + track.clientHeight;
    function refill() {
      var now = track.clientWidth + "x" + track.clientHeight;
      if (now === last) return;
      fillLists();
      last = track.clientWidth + "x" + track.clientHeight;
    }
    if (window.ResizeObserver) new ResizeObserver(refill).observe(track);
    else window.addEventListener("resize", refill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fillLists);

    prev.addEventListener("click", function () { go(indexInView() - 1); });
    next.addEventListener("click", function () { go(indexInView() + 1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(indexInView() - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(indexInView() + 1); }
    });

    var raf = 0;
    // a swipe or wheel takes over from an unfinished ‹ › scroll
    ["wheel", "touchstart", "pointerdown"].forEach(function (ev) {
      track.addEventListener(ev, function () { targetLeft = null; }, { passive: true });
    });
    track.addEventListener("scroll", function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        if (targetLeft !== null) {
          if (Math.abs(track.scrollLeft - targetLeft) > 2) return;
          targetLeft = null;
        }
        paint(indexInView());
      });
    }, { passive: true });

    paint(0);
  });

  /* ── Liquid-glass refraction (progressive enhancement) ────────────────────
     backdrop-filter: url(#frosted) — an SVG displacement-map lens — only
     renders in Chromium. Safari/Firefox parse it but paint nothing, which
     would silently REMOVE the fallback blur, so gate it to Chromium and
     keep the plain blur-glass everywhere else. */
  var isChromium = !!window.chrome && CSS.supports("backdrop-filter", "url(#frosted)");
  if (isChromium && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("lg-on");
  }
})();
