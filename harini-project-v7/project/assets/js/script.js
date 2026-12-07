/* === header.js === */
(function () {
/* =========================================
   SPOTLY - SHARED HEADER SCRIPT (from the 262 project)
   RTL switch + dark/light switch + header builder, in one file.
   Load with <script src="assets/js/header.js"></script> at the end of <body>
   (or in <head> with defer) and keep <header id="sp-header"></header> on the page.
   Page default theme = the data-theme written on <html> until the visitor picks one.
========================================= */
(function () {
    var KEY = "spotly_direction";
    var root = document.documentElement;

    function read() {
        try { return localStorage.getItem(KEY); } catch (e) { return null; }
    }

    function apply(dir, save) {
        root.setAttribute("dir", dir);
        if (save) { try { localStorage.setItem(KEY, dir); } catch (e) {} }
        var pressed = dir === "rtl" ? "true" : "false";
        document.querySelectorAll("[data-rtl-toggle]").forEach(function (b) {
            b.setAttribute("aria-pressed", pressed);
        });
        document.dispatchEvent(new CustomEvent("spotly:dirchange", { detail: { dir: dir } }));
    }

    apply(read() === "rtl" ? "rtl" : "ltr", false);

    window.SpotlyRTL = {
        get: function () { return root.getAttribute("dir"); },
        toggle: function () { apply(this.get() === "rtl" ? "ltr" : "rtl", true); },
        sync: function () { apply(this.get(), false); }
    };

    document.addEventListener("click", function (e) {
        if (e.target.closest("[data-rtl-toggle], .rtl-toggle-btn")) window.SpotlyRTL.toggle();
    });
})();




/* ===== MERGED FROM theme.js: shared theme controller ===== */
(function () {
    var KEY = "spotly_theme";
    var root = document.documentElement;

    function read() {
        try { return localStorage.getItem(KEY); } catch (e) { return null; }
    }

    function apply(theme, save) {
        root.setAttribute("data-theme", theme);
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "light" ? "#FFFFFF" : "#131313");
        if (save) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
        document.dispatchEvent(new CustomEvent("spotly:themechange", { detail: { theme: theme } }));
    }

    /* default = the data-theme written on <html> in each page until the visitor picks one */
    var DEF = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    apply(read() === "light" ? "light" : read() === "dark" ? "dark" : DEF, false);

    window.SpotlyTheme = {
        get: function () { return root.getAttribute("data-theme"); },
        toggle: function () {
            root.classList.add("theme-anim");
            apply(this.get() === "light" ? "dark" : "light", true);
            setTimeout(function () { root.classList.remove("theme-anim"); }, 600);
        }
    };

    document.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-theme-toggle], .theme-toggle-btn");
        if (!btn) return;
        window.SpotlyTheme.toggle();
        btn.setAttribute("aria-label", window.SpotlyTheme.get() === "light" ? "Switch to dark mode" : "Switch to light mode");
    });

})();


// ================HEADER.JS===========================//

/* =========================================
   SPOTLY - HEADER COMPONENT
   Builds the header markup (shared by every page), dropdowns,
   mobile drawer, scroll state. Theme + RTL live in theme.js / rtl.js.
========================================= */
(function () {

    /* ---------- Lucide-style 24px stroke icons ---------- */
    var ICONS = {
        parking:  '<rect width="18" height="18" x="3" y="3" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
        chevron:  '<path d="m6 9 6 6 6-6"/>',
        house:    '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        gem:      '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
        user:     '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        shield:   '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        login:    '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
        arrow:    '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
        moon:     '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
        /* plain globe (no label, no dropdown) - LTR / RTL switch */
        rtl:      '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'
    };

    function icon(name, cls) {
        return '<svg class="sp-i ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
               'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
    }

    /* ---------- navigation model ---------- */
    var NAV = [
        { label: "Home", children: [
            { label: "Home classic", desc: "Warm, timeless & welcoming", href: "index.html" },
            { label: "Home luxury",  desc: "Premium, cinematic experience", href: "home-2.html" }
        ]},
        { label: "About us",      href: "about.html" },
        { label: "Parking plans", href: "parking%20plans.html" },
        { label: "Pricing",       href: "pricing.html" },
        { label: "Locations",     href: "location.html" },
        { label: "Contact us",    href: "contact.html" },
        { label: "Dashboard", end: true, children: [
            { label: "Customer dashboard",  desc: "Bookings, passes & receipts", href: "user-dashboard.html" },
            { label: "Admin dashboard", desc: "Slots, users & revenue",      href: "admin-dashboard.html" }
        ]}
    ];

    var current = (location.pathname.split("/").pop() || "index.html").toLowerCase();

    function build() {
        var items = NAV.map(function (n) {
            if (!n.children) {
                return '<div class="sp-item"><a class="sp-link' + (current === n.href.toLowerCase() ? " is-active" : "") +
                       '" href="' + n.href + '">' + n.label + '</a></div>';
            }
            var active = n.children.some(function (c) { return c.href.toLowerCase() === current; });
            var subs = n.children.map(function (c) {
                return '<a class="sp-sub' + (c.href.toLowerCase() === current ? " is-active" : "") + '" href="' + c.href + '">' +
                       '' +
                       '<span class="sp-sub-txt"><strong>' + c.label + '</strong><small>' + c.desc + '</small></span></a>';
            }).join("");
            return '<div class="sp-item' + (n.end ? " end" : "") + '">' +
                   '<button type="button" class="sp-link' + (active ? " is-active" : "") + '" aria-haspopup="true" aria-expanded="false">' +
                   n.label + icon("chevron", "sp-caret") + '</button>' +
                   '<div class="sp-panel"><div class="sp-panel-inner">' + subs + '</div></div></div>';
        }).join("");

        var loginBtn = '<a class="sp-login" href="login.html"><span class="sp-login-ico">' + icon("login") + '</span>' +
                       '<span>Login</span>' + icon("arrow", "sp-login-arrow") + '</a>';

        return '' +
        '<div class="sp-bar">' +
            '<a class="sp-logo" href="index.html" aria-label="SPOTLY home">' +
                '<span class="sp-logo-mark">' + icon("parking") + '</span>' +
                '<span class="sp-logo-text">SPOT<span>LY</span></span>' +
            '</a>' +
            '<div class="sp-right">' +
                '<nav class="sp-nav" id="sp-nav" aria-label="Primary">' + items +
                    '<div class="sp-drawer-login">' + loginBtn + '</div>' +
                '</nav>' +
                '<div class="sp-actions">' +
                    '<button type="button" class="sp-icon-btn" data-rtl-toggle aria-pressed="false" aria-label="Toggle right-to-left layout" title="Change direction">' + icon("rtl", "sp-rtl-ico") + '</button>' +
                    '<button type="button" class="sp-icon-btn sp-theme-btn" data-theme-toggle aria-label="Toggle dark / light mode" title="Dark / Light">' + icon("sun", "sp-sun") + icon("moon", "sp-moon") + '</button>' +
                    loginBtn +
                '</div>' +
                '<button type="button" class="sp-burger" id="sp-burger" aria-label="Open menu" aria-expanded="false" aria-controls="sp-nav"><span></span><span></span><span></span></button>' +
            '</div>' +
        '</div>' +
        '<div class="sp-overlay" id="sp-overlay"></div>';
    }

    function init() {
        /* login & sign up pages have no header / footer */
        if (document.body && (document.body.dataset.page === "auth" || document.body.dataset.page === "dashboard")) return;
        var hd = document.getElementById("sp-header");
        if (!hd) {
            hd = document.createElement("header");
            hd.id = "sp-header";
            document.body.insertBefore(hd, document.body.firstChild);
        }
        hd.className = "sp-hd";
        hd.innerHTML = build();
        if (window.SpotlyRTL) window.SpotlyRTL.sync();

        var nav = hd.querySelector("#sp-nav");
        var burger = hd.querySelector("#sp-burger");
        var overlay = hd.querySelector("#sp-overlay");
        var items = [].slice.call(hd.querySelectorAll(".sp-item"));
        var canHover = window.matchMedia("(hover: hover) and (min-width: 1025px)");
        var timers = new WeakMap();

        function closeAll(except) {
            items.forEach(function (it) {
                if (it !== except && it.classList.contains("open")) {
                    it.classList.remove("open");
                    var b = it.querySelector("button.sp-link");
                    if (b) b.setAttribute("aria-expanded", "false");
                }
            });
        }

        function setOpen(it, state) {
            var b = it.querySelector("button.sp-link");
            if (!b) return;
            if (state) closeAll(it);
            it.classList.toggle("open", state);
            b.setAttribute("aria-expanded", String(state));
        }

        items.forEach(function (it) {
            var b = it.querySelector("button.sp-link");
            if (!b) return;
            b.addEventListener("click", function () { setOpen(it, !it.classList.contains("open")); });
            it.addEventListener("mouseenter", function () {
                if (!canHover.matches) return;
                clearTimeout(timers.get(it)); setOpen(it, true);
            });
            it.addEventListener("mouseleave", function () {
                if (!canHover.matches) return;
                timers.set(it, setTimeout(function () { setOpen(it, false); }, 140));
            });
        });

        function setMenu(state) {
            nav.classList.toggle("open", state);
            burger.classList.toggle("is-open", state);
            overlay.classList.toggle("show", state);
            burger.setAttribute("aria-expanded", String(state));
            burger.setAttribute("aria-label", state ? "Close menu" : "Open menu");
            document.body.style.overflow = state ? "hidden" : "";
            if (!state) closeAll();
        }

        burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
        overlay.addEventListener("click", function () { setMenu(false); });

        document.addEventListener("click", function (e) {
            if (!hd.contains(e.target)) closeAll();
        });

        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            closeAll();
            if (nav.classList.contains("open")) { setMenu(false); burger.focus(); }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 1024 && nav.classList.contains("open")) setMenu(false);
        });

        var darkHero = document.querySelector(".hx");   /* home hero is dark in both themes */
        function onScroll() {
            hd.classList.toggle("is-scrolled", window.scrollY > 16);
            hd.classList.toggle("sp-on-dark", !!darkHero && darkHero.getBoundingClientRect().bottom > 84);
        }
        window.addEventListener("resize", onScroll);
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();





})();

/* === hero.js === */
(function () {
/* =====================================================================
   SPOTLY HERO  -  hero.js  (Classic .hx  +  Luxury .hy)
   Vehicle rotator, bay highlighter, counters, pointer parallax, particles
   ===================================================================== */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- shared: pointer parallax (smoothed, sets --mx / --my) ---------- */
  function parallax(hero) {
    if (reduce || !fine) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function step() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      hero.style.setProperty("--mx", cx.toFixed(3));
      hero.style.setProperty("--my", cy.toFixed(3));
      raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(step) : null;
    }
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    });
    hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
  }

  /* ---------- shared: floating particles on a canvas ---------- */
  function particles(hero, canvas, rgb, up) {
    if (!canvas || reduce) return;
    var ctx = canvas.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, list = [], visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    function mk(init) {
      return { x: Math.random() * W, y: init ? Math.random() * H : (up ? H + 10 : -10), r: Math.random() * 1.7 + .4,
               v: Math.random() * .38 + .12, d: (Math.random() - .5) * .2, a: Math.random() * .6 + .2, p: Math.random() * 6.28 };
    }
    function size() {
      var r = hero.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      list = []; for (var i = 0; i < (W < 768 ? 26 : 64); i++) list.push(mk(true));
    }
    function draw(t) {
      if (visible && !document.hidden) {
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < list.length; i++) {
          var p = list[i];
          p.y += up ? -p.v : p.v; p.x += p.d + Math.sin(t / 1800 + p.p) * .12;
          if (p.y < -12 || p.y > H + 12) list[i] = p = mk(false);
          ctx.beginPath(); ctx.fillStyle = "rgba(" + rgb + "," + (p.a * (.55 + .45 * Math.sin(t / 700 + p.p))).toFixed(3) + ")";
          ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }
    size(); window.addEventListener("resize", size); requestAnimationFrame(draw);
  }

  /* ---------- shared: vehicle swapper with in/out animation ---------- */
  function Rotator(imgs, onChange, delay) {
    var idx = 0, timer = null, paused = false;
    function show(n, instant) {
      n = (n + imgs.length) % imgs.length;
      var prev = imgs[idx];
      if (n !== idx || instant) {
        if (prev && !instant) { prev.classList.remove("is-in"); prev.classList.add("is-out"); }
        setTimeout(function () { if (prev && prev !== imgs[idx]) prev.classList.remove("is-out"); }, 700);
      }
      idx = n;
      var cur = imgs[idx]; cur.classList.remove("is-out");
      void cur.offsetWidth; cur.classList.add("is-in");
      onChange && onChange(idx);
    }
    function start() { if (reduce || timer) return; timer = setInterval(function () { if (!paused && !document.hidden) show(idx + 1); }, delay); }
    return {
      show: function (n) { show(n); if (timer) { clearInterval(timer); timer = null; start(); } },
      start: start, init: function () { show(0, true); start(); },
      pause: function (v) { paused = v; }, get index() { return idx; }
    };
  }

  /* =====================  CLASSIC  ===================== */
  (function () {
    var hero = document.querySelector(".hx");
    if (!hero) return;
    parallax(hero);
    particles(hero, hero.querySelector(".hx-dust"), "255,164,94", true);

    var imgs = [].slice.call(hero.querySelectorAll(".hx-veh"));
    var chips = [].slice.call(hero.querySelectorAll(".hx-chips button"));
    var bays = [].slice.call(hero.querySelectorAll(".hx-bays button"));
    var wrap = hero.querySelector(".hx-veh-wrap");
    var bay = 2;

    function setBay(n) {
      bay = n;
      bays.forEach(function (b, i) { b.classList.toggle("on", i === n); });
      var w = hero.querySelector(".hx-bays").getBoundingClientRect().width / 4;
      wrap.style.setProperty("--bx", ((n - 1.5) * w * 0.28).toFixed(1) + "px");
    }

    var rot = Rotator(imgs, function (i) {
      chips.forEach(function (c, k) { c.classList.toggle("on", k === i); });
      setBay([2, 0, 3, 1][i % 4]);
    }, 4600);

    chips.forEach(function (c, i) { c.addEventListener("click", function () { rot.show(i); }); });
    bays.forEach(function (b, i) { b.addEventListener("click", function () { setBay(i); }); });
    hero.querySelector(".hx-stage").addEventListener("pointerenter", function () { rot.pause(true); });
    hero.querySelector(".hx-stage").addEventListener("pointerleave", function () { rot.pause(false); });
    rot.init();

    /* counters (1.6s ease-out, starts when visible) */
    var nums = [].slice.call(hero.querySelectorAll("[data-count]"));
    function run(el) {
      var to = parseFloat(el.dataset.count), suf = el.dataset.suffix || "", t0 = null, dur = 1700;
      if (reduce) { el.textContent = to.toLocaleString("en-US") + suf; return; }
      function f(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e).toLocaleString("en-US") + suf;
        if (p < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }
    var go = function () { setTimeout(function () { nums.forEach(run); }, 1100); };
    go();

    /* stat card spotlight follows pointer */
    hero.querySelectorAll(".hx-stats li").forEach(function (li) {
      li.addEventListener("pointermove", function (e) { li.style.setProperty("--sx", (e.clientX - li.getBoundingClientRect().left) + "px"); });
    });

    window.addEventListener("resize", function () { setBay(bay); });
  })();

  /* =====================  LUXURY  ===================== */
  (function () {
    var hero = document.querySelector(".hy");
    if (!hero) return;
    parallax(hero);
    particles(hero, hero.querySelector(".hy-dust"), "243,220,162", true);

    /* twinkling stars */
    var sc = hero.querySelector(".hy-stars");
    if (sc && !reduce) {
      var c = sc.getContext("2d"), st = [], W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
      var sz = function () {
        var r = hero.getBoundingClientRect(); W = r.width; H = r.height * .6;
        sc.width = W * dpr; sc.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
        st = []; for (var i = 0; i < 70; i++) st.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.1 + .3, p: Math.random() * 6.28 });
      };
      var tw = function (t) {
        c.clearRect(0, 0, W, H);
        st.forEach(function (s) { c.fillStyle = "rgba(255,255,255," + (.15 + .5 * Math.abs(Math.sin(t / 1400 + s.p))).toFixed(2) + ")"; c.fillRect(s.x, s.y, s.r, s.r); });
        requestAnimationFrame(tw);
      };
      sz(); window.addEventListener("resize", sz); requestAnimationFrame(tw);
    }

    var imgs = [].slice.call(hero.querySelectorAll(".hy-car"));
    var sel = hero.querySelector("#hyVehicle");
    var keys = imgs.map(function (i) { return i.dataset.key; });
    var rot = Rotator(imgs, function (i) { if (sel) sel.value = keys[i]; }, 5600);
    if (sel) sel.addEventListener("change", function () { var n = keys.indexOf(sel.value); if (n > -1) rot.show(n); });
    hero.querySelector(".hy-stage").addEventListener("pointerenter", function () { rot.pause(true); });
    hero.querySelector(".hy-stage").addEventListener("pointerleave", function () { rot.pause(false); });
    rot.init();

    /* default start date = today (dd-mm-yyyy placeholder replaced by native picker) */
    var d = hero.querySelector("#hyDate");
    if (d && !d.value) { var n = new Date(); d.min = n.toISOString().slice(0, 10); }

    /* check availability -> pricing with the chosen options */
    var go = hero.querySelector("#hyCheck");
    if (go) go.addEventListener("click", function (e) {
      e.preventDefault();
      var q = new URLSearchParams({ location: hero.querySelector("#hyLocation").value, date: (d && d.value) || "", vehicle: sel.value });
      window.location.href = "user-dashboard.html?" + q.toString();
    });
  })();
})();

})();

/* === page-banner.js === */
(function () {
/* SPOTLY - shared page banner
   1) If a vehicle image URL fails to load, the built-in placeholder is shown.
   2) The road animation pauses while the banner is scrolled out of view. */
(function () {
    "use strict";

    function fallback(img) {
        var f = img.getAttribute("data-fallback");
        if (!f || img.__fb) return;
        img.__fb = 1;
        img.src = f;
    }

    document.querySelectorAll(".pb-veh img[data-fallback]").forEach(function (img) {
        img.addEventListener("error", function () { fallback(img); });
        if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fallback(img);
    });

    var banners = [].slice.call(document.querySelectorAll(".pb-banner"));
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle("pb-paused", !e.isIntersecting); });
    }, { threshold: 0 });
    banners.forEach(function (b) { io.observe(b); });
})();

/* ---------- banner showcase stage: real vehicle renders + animated info cards ---------- */
(function () {
    "use strict";
    var I = {
        pin:    '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        bolt:   '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
        car:    '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
        clock:  '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        tag:    '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        check:  '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
        layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
        repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
        key:    '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
        users:  '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>'
    };
    var IMG = "../assets/images/";
    var SETS = {
        location: { live: "52 locations live",
            v: [["car-luxury-real.png", "Cars & SUVs"], ["Van.png", "Vans & campers"], ["Scooter.png", "Scooters & bikes"]],
            c: [["pin", "52 US Locations", "Coast to coast"], ["shield", "Gated & Monitored", "24/7 CCTV"], ["bolt", "EV Charging", "On select bays"]] },
        about: { live: "Open 24 / 7",
            v: [["car-classic-real.png", "Cars & SUVs"], ["bbike.png", "Motorcycles"], ["Bicycle.png", "Cycles"]],
            c: [["car", "Every vehicle", "Cycle, scooter, car & truck"], ["shield", "24/7 Secure Access", "Monitored round the clock"], ["pin", "Prime Locations", "Close to where you go"]] },
        pricing: { live: "Fixed rates",
            v: [["car-luxury-real.png", "Car plans"], ["Scooter.png", "Scooter plans"], ["Van.png", "Van plans"]],
            c: [["tag", "Fixed Rates", "No surge, ever"], ["check", "No Hidden Fees", "What you see is what you pay"], ["clock", "Hourly to Yearly", "Pick your plan"]] },
        plans: { live: "6 vehicle classes",
            v: [["Van.png", "Vans & trucks"], ["car-classic-real.png", "Cars & SUVs"], ["bbike.png", "Motorcycles"], ["Bicycle.png", "Cycles"]],
            c: [["layers", "6 Vehicle Classes", "Bays sized for each one"], ["calendar", "Flexible Plans", "Hourly to yearly"], ["repeat", "Switch Any Time", "Keep your bay"]] }
    };
    I.calendar = '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>';
    function ico(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }

    document.querySelectorAll(".pb-stage[data-pb-stage]").forEach(function (el) {
        var s = SETS[el.getAttribute("data-pb-stage")]; if (!s) return;
        var DUR = 3800;
        var slides = s.v.map(function (v, i) {
            return '<div class="pb-veh-slide' + (i ? "" : " on") + '"><img src="' + IMG + v[0] + '" alt="" loading="eager" decoding="async"' + (/bicycle/i.test(v[0]) ? ' class="is-cycle"' : "") + '></div>';
        }).join("");
        var dots = s.v.map(function (v, i) { return '<button type="button" aria-label="' + v[1] + '"' + (i ? "" : ' class="on"') + '></button>'; }).join("");
        var cards = s.c.map(function (c, i) {
            return '<div class="pb-info pb-info-' + (i + 1) + '"><span class="pb-info-ico">' + ico(c[0]) + '</span><span><b>' + c[1] + '</b><small>' + c[2] + '</small></span></div>';
        }).join("");
        el.innerHTML = '<div class="pb-stage-in"><div class="pb-panel">' +
            '<i class="pb-glow"></i><i class="pb-ring"></i><i class="pb-ring2"></i><i class="pb-floor"></i>' + slides +
            '<span class="pb-live"><i></i>' + s.live + '</span>' +
            '<div class="pb-cap"><strong>' + s.v[0][1] + '</strong><div class="pb-dots" style="--dur:' + DUR + 'ms">' + dots + '</div></div></div>' + '<div class="pb-infos">' + cards + '</div></div>';

        var sl = [].slice.call(el.querySelectorAll(".pb-veh-slide")), dt = [].slice.call(el.querySelectorAll(".pb-dots button")),
            cap = el.querySelector(".pb-cap strong"), cur = 0, timer;
        function go(n) {
            if (n === cur) return;
            sl[cur].classList.remove("on"); sl[cur].classList.add("off"); dt[cur].classList.remove("on");
            var prev = cur; setTimeout(function () { sl[prev].classList.remove("off"); }, 950);
            cur = n; sl[cur].classList.add("on"); void dt[cur].offsetWidth; dt[cur].classList.add("on");
            cap.style.opacity = 0; setTimeout(function () { cap.textContent = s.v[cur][1]; cap.style.opacity = 1; }, 220);
        }
        function start() { clearInterval(timer); timer = setInterval(function () { go((cur + 1) % sl.length); }, DUR); }
        dt.forEach(function (b, i) { b.addEventListener("click", function () { go(i); start(); }); });
        start();
        document.addEventListener("visibilitychange", function () { document.hidden ? clearInterval(timer) : start(); });

        /* 3D tilt that follows the mouse */
        var inner = el.querySelector(".pb-stage-in");
        if (window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && window.matchMedia("(hover:hover)").matches) {
            el.addEventListener("mousemove", function (e) {
                var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
                inner.style.transform = "rotateY(" + (x * 9) + "deg) rotateX(" + (-y * 7) + "deg)";
            });
            el.addEventListener("mouseleave", function () { inner.style.transform = ""; });
        }
    });
})();

})();

/* === about-luxury-section.js === */
(function () {
/* SPOTLY - About page: reveals, counters, team accordion, testimonial deck */
(function () {
    "use strict";
    var $ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hasIO = "IntersectionObserver" in window;
    document.documentElement.classList.add("ab-ready");

    /* scroll reveal */
    var fx = $(".ab-fx");
    if (!hasIO || reduce) fx.forEach(function (e) { e.classList.add("in"); });
    else {
        var io = new IntersectionObserver(function (en) {
            en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
        }, { threshold: .15, rootMargin: "0px 0px -40px 0px" });
        fx.forEach(function (e) { io.observe(e); });
    }

    /* counters (supports decimals) */
    function count(el) {
        var end = parseFloat(el.getAttribute("data-count")), dec = +el.getAttribute("data-dec") || 0, suf = el.getAttribute("data-suffix") || "", t0 = null;
        var fmt = function (v) { return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; };
        if (reduce) { el.textContent = fmt(end); return; }
        (function step(t) {
            if (t0 === null) t0 = t;
            var p = Math.min((t - t0) / 1700, 1);
            el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        })(performance.now());
    }
    var nums = $("[data-count]");
    if (!hasIO) nums.forEach(count);
    else {
        var io2 = new IntersectionObserver(function (en) {
            en.forEach(function (x) { if (x.isIntersecting) { count(x.target); io2.unobserve(x.target); } });
        }, { threshold: .6 });
        nums.forEach(function (n) { io2.observe(n); });
    }

    /* team accordion: hover on desktop, tap / Enter / focus everywhere */
    var team = $(".ab-m");
    function open(m) { team.forEach(function (t) { var on = t === m; t.classList.toggle("on", on); t.setAttribute("aria-expanded", on); }); }
    var hoverMQ = window.matchMedia("(hover:hover) and (min-width:1025px)");
    team.forEach(function (m) {
        m.addEventListener("mouseenter", function () { if (hoverMQ.matches) open(m); });
        m.addEventListener("click", function () { open(m); });
        m.addEventListener("focus", function () { open(m); });
        m.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(m); } });
    });

    /* service cards: soft spotlight that follows the pointer */
    $(".ab-svc-card").forEach(function (c) {
        c.addEventListener("pointermove", function (e) {
            var r = c.getBoundingClientRect();
            c.style.setProperty("--mx", (e.clientX - r.left) + "px");
            c.style.setProperty("--my", (e.clientY - r.top) + "px");
        });
    });

    /* testimonial deck */
    var rv = document.querySelector(".ab-rv"), cards = $(".ab-q"), dots = $(".ab-dots button"), cur = 0, n = cards.length;
    if (!rv || !n) return;
    function render() {
        cards.forEach(function (c, i) {
            var o = (i - cur + n) % n;
            c.setAttribute("data-o", o);
            c.setAttribute("aria-hidden", o !== 0);
        });
        dots.forEach(function (d, i) {
            var on = i === cur;
            d.classList.remove("on"); d.setAttribute("aria-current", on);
            if (on) { void d.offsetWidth; d.classList.add("on"); }
        });
    }
    function go(i) { cur = (i + n) % n; render(); }
    $(".ab-nav[data-dir]").forEach(function (b) { b.addEventListener("click", function () { go(cur + (+b.getAttribute("data-dir"))); }); });
    dots.forEach(function (d, i) { d.addEventListener("click", function () { go(i); }); });
    /* autoplay: the active dot's fill animation ends -> next card */
    $(".ab-dots")[0].addEventListener("animationend", function (e) { if (e.animationName === "abFill") go(cur + 1); });
    ["mouseenter", "focusin", "touchstart"].forEach(function (ev) { rv.addEventListener(ev, function () { rv.classList.add("paused"); }, { passive: true }); });
    ["mouseleave", "focusout"].forEach(function (ev) { rv.addEventListener(ev, function () { rv.classList.remove("paused"); }); });
    /* swipe */
    var deck = $(".ab-deck")[0], x0 = null;
    deck.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    deck.addEventListener("pointerup", function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
    });
    deck.addEventListener("pointercancel", function () { x0 = null; });
    rv.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1); });
    render();
})();

})();

/* === home-luxury.js === */
(function () {
/* =====================================================================
   SPOTLY - HOME LUXURY JS
   Dust canvas, vehicle class switcher, environmental HUD ticker,
   VIP review carousel, and scroll reveal animations.
   ===================================================================== */

(function () {
  "use strict";

  var doc = document;
  var docEl = doc.documentElement;
  docEl.classList.add("lxjs");

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || doc).querySelectorAll(s)); }

  /* ---------------------------------------------------------
     1. HERO DUST PARTICLE CANVAS
     --------------------------------------------------------- */
  var canvas = $(".hl-dust");
  if (canvas && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ctx = canvas.getContext("2d");
    var w = 0, h = 0;
    var particles = [];
    var count = window.innerWidth <= 767 ? 25 : 55;

    function resizeCanvas() {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.8 + 0.6,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -Math.random() * 0.6 - 0.2,
        alpha: Math.random() * 0.6 + 0.2
      });
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(242, 139, 53, 0.75)";
      particles.forEach(function (p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(242, 139, 53," + p.alpha + ")";
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;

        if (p.y < 0) { p.y = h; p.x = Math.random() * w; }
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

  /* ---------------------------------------------------------
     2. VEHICLE CLASS FILTER TABS
     --------------------------------------------------------- */
  var tabButtons = $$(".lx-tab-btn");
  var fleetCards = $$(".lx-fleet-card");

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      tabButtons.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");

      var targetCat = btn.dataset.target;
      fleetCards.forEach(function (card) {
        var cat = card.dataset.cat;
        if (targetCat === "all" || cat === targetCat) {
          card.style.display = "";
          card.classList.add("in");
          card.style.opacity = "1";
          card.style.transform = "none";
        } else {
          card.style.display = "none";
        }
      });
    });
  });

  /* ---------------------------------------------------------
     3. ENVIRONMENTAL HUD TELEMETRY JITTER
     --------------------------------------------------------- */
  var gaugeVal = $(".lx-g-val");
  if (gaugeVal) {
    setInterval(function () {
      var temp = (20.5 + (Math.random() * 0.6)).toFixed(1);
      gaugeVal.textContent = temp + "°C";
    }, 3500);
  }

  /* ---------------------------------------------------------
     4. VIP REVIEWS CAROUSEL
     --------------------------------------------------------- */
  var revContainer = $("#lxRev");
  var prevBtn = $("#lxPrev");
  var nextBtn = $("#lxNext");
  var dotsContainer = $("#lxDots");
  var cards = $$(".lx-rc", revContainer);
  var revIdx = 0;
  var revTimer = null;

  function getItemsPerSlide() {
    var width = window.innerWidth;
    if (width <= 767) return 1;
    if (width <= 1024) return 2;
    return 3;
  }

  function getPages() {
    return Math.max(1, cards.length - getItemsPerSlide() + 1);
  }

  if (dotsContainer && cards.length > 0) {
    dotsContainer.innerHTML = cards.map(function (_, i) {
      return '<button type="button" aria-label="Review page ' + (i + 1) + '"></button>';
    }).join("");
  }

  function updateSlider(idx) {
    var maxPages = getPages();
    revIdx = (idx + maxPages) % maxPages;
    var firstCard = cards[0];
    if (!firstCard || !revContainer) return;

    var step = firstCard.offsetWidth + 24;
    var isRTL = docEl.dir === "rtl";
    var direction = isRTL ? 1 : -1;
    revContainer.style.transform = "translateX(" + (direction * revIdx * step) + "px)";

    $$("#lxDots button").forEach(function (dot, k) {
      dot.className = k === revIdx ? "on" : "";
      dot.hidden = k >= maxPages;
    });
  }

  function startAuto() {
    clearInterval(revTimer);
    revTimer = setInterval(function () {
      updateSlider(revIdx + 1);
    }, 5500);
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      updateSlider(revIdx - 1);
      startAuto();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      updateSlider(revIdx + 1);
      startAuto();
    });
  }
  $$("#lxDots button").forEach(function (dot, k) {
    dot.addEventListener("click", function () {
      updateSlider(k);
      startAuto();
    });
  });

  window.addEventListener("resize", function () {
    updateSlider(Math.min(revIdx, getPages() - 1));
  });

  updateSlider(0);
  startAuto();

  /* ---------------------------------------------------------
     5. NUMBER COUNTERS ANIMATION
     --------------------------------------------------------- */
  function runCounter(el) {
    var target = +el.dataset.count;
    var dec = +el.dataset.dec || 0;
    var suffix = el.dataset.suffix || "";
    var startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / 1600, 1);
      var easeVal = target * (1 - Math.pow(1 - progress, 3));
      var formatted = dec > 0 ? easeVal.toFixed(dec) : Math.round(easeVal).toLocaleString("en-US");
      el.textContent = formatted + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------
     6. SCROLL REVEALS
     --------------------------------------------------------- */
  var observer = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);

          $$("[data-count]", entry.target).forEach(runCounter);
        });
      }, { threshold: 0.12 })
    : null;

  $$(".lx-rv").forEach(function (el) {
    if (observer) {
      observer.observe(el);
    } else {
      el.classList.add("in");
      $$("[data-count]", el).forEach(runCounter);
    }
  });

  /* ---------------------------------------------------------
     7. NEWSLETTER FORM
     --------------------------------------------------------- */
  var newsForm = $("#lxNews");
  if (newsForm) {
    newsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var mailInput = $("#lxMail");
      var msgEl = $("#lxMsg");
      var isValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((mailInput.value || "").trim());

      msgEl.className = isValid ? "ok" : "bad";
      msgEl.textContent = isValid
        ? "Invitation confirmed. Check your email for private booking access."
        : "Please enter a valid email address.";

      if (isValid) {
        mailInput.value = "";
      }
    });
  }

  var year = $("#current-year");
  if (year) year.textContent = new Date().getFullYear();

})();

})();

/* === locations.js === */
(function () {
/* =====================================================================
   SPOTLY - LOCATIONS PAGE  (prefix: lc-)
   - USA dot map + pins, city list, search + vehicle filter
   - featured facility cards, vehicle accordion, counters, reveal
   Photos use the shared loader (data-photo keys are in script.js).
   ===================================================================== */
(function () {
    "use strict";
    if (!document.body.classList.contains("lc-page")) return;

    var root = document.documentElement;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("lc-ready");

    /* ---------- data ---------- */
    var VEH = {
        cycle:   { label: "Cycle",   icon: "fa-bicycle" },
        scooter: { label: "Scooter", icon: "fa-bolt" },
        bike:    { label: "Bike",    icon: "fa-motorcycle" },
        car:     { label: "Car",     icon: "fa-car-side" },
        van:     { label: "Van",     icon: "fa-van-shuttle" },
        truck:   { label: "Truck",   icon: "fa-truck" },
        lorry:   { label: "Lorry",   icon: "fa-truck-moving" }
    };
    var ALL = ["cycle", "scooter", "bike", "car", "van", "truck", "lorry"];

    /* addresses are sample text - replace with your real facility details */
    var CITIES = [
        { id: "ny",  city: "New York",    st: "NY", state: "New York",   lat: 40.71, lon: -74.00,  photo: "lc-ny",  area: "Downtown Manhattan",  addr: "120 Harbor Street",       zip: "10004", cap: 640,  used: 71, from: 129, tel: "(212) 555-0142", v: ["cycle", "scooter", "bike", "car", "van"] },
        { id: "la",  city: "Los Angeles", st: "CA", state: "California", lat: 34.05, lon: -118.24, photo: "lc-la",  area: "Arts District",       addr: "455 Mercer Avenue",       zip: "90013", cap: 820,  used: 64, from: 99,  tel: "(213) 555-0118", v: ALL },
        { id: "chi", city: "Chicago",     st: "IL", state: "Illinois",   lat: 41.88, lon: -87.63,  photo: "lc-chi", area: "The Loop",            addr: "88 Lakeshore Drive",      zip: "60601", cap: 560,  used: 58, from: 89,  tel: "(312) 555-0173", v: ["cycle", "scooter", "bike", "car", "van", "truck"] },
        { id: "hou", city: "Houston",     st: "TX", state: "Texas",      lat: 29.76, lon: -95.37,  photo: "lc-hou", area: "East Downtown",       addr: "310 Bayou Parkway",       zip: "77002", cap: 1100, used: 52, from: 69,  tel: "(713) 555-0156", v: ["bike", "car", "van", "truck", "lorry"] },
        { id: "mia", city: "Miami",       st: "FL", state: "Florida",    lat: 25.76, lon: -80.19,  photo: "lc-mia", area: "Brickell",            addr: "27 Palm Court",           zip: "33131", cap: 480,  used: 77, from: 109, tel: "(305) 555-0129", v: ["cycle", "scooter", "bike", "car"] },
        { id: "sea", city: "Seattle",     st: "WA", state: "Washington", lat: 47.61, lon: -122.33, photo: "lc-sea", area: "South Lake Union",    addr: "905 Cascade Way",         zip: "98109", cap: 520,  used: 6,  from: 95,  tel: "(206) 555-0161", v: ["cycle", "scooter", "bike", "car", "van"] },
        { id: "den", city: "Denver",      st: "CO", state: "Colorado",   lat: 39.74, lon: -104.99, photo: "lc-den", area: "RiNo",                addr: "612 Larimer Row",         zip: "80205", cap: 700,  used: 49, from: 79,  tel: "(303) 555-0187", v: ["bike", "car", "van", "truck", "lorry"] },
        { id: "atl", city: "Atlanta",     st: "GA", state: "Georgia",    lat: 33.75, lon: -84.39,  photo: "lc-atl", area: "Midtown",             addr: "74 Peachtree Court",      zip: "30309", cap: 660,  used: 61, from: 85,  tel: "(404) 555-0134", v: ["cycle", "scooter", "bike", "car", "van"] },
        { id: "phx", city: "Phoenix",     st: "AZ", state: "Arizona",    lat: 33.45, lon: -112.07, photo: "lc-phx", area: "Roosevelt Row",       addr: "230 Desert Willow Blvd",  zip: "85004", cap: 900,  used: 55, from: 75,  tel: "(602) 555-0195", v: ALL }
    ];
    var FEATURED = ["ny", "la", "chi", "hou", "mia", "sea"];

    function byId(id) { return document.getElementById(id); }
    function $$(sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); }
    function photos(ctx) { if (window.SpotlyPhotos) window.SpotlyPhotos.apply(ctx); }
    function fmt(n) { return n.toLocaleString("en-US"); }
    function free(c) { return Math.round(c.cap * (100 - c.used) / 100); }

    /* ---------- reveal ---------- */
    (function () {
        var els = $$(".lc-reveal");
        if (!("IntersectionObserver" in window) || reduce) { els.forEach(function (e) { e.classList.add("in"); }); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
        els.forEach(function (e) { io.observe(e); });

        var tl = byId("lc-timeline");
        if (tl) {
            var io2 = new IntersectionObserver(function (en) {
                if (en[0].isIntersecting) { tl.classList.add("drawn"); io2.disconnect(); }
            }, { threshold: 0.3 });
            io2.observe(tl);
        }
    })();

    /* ---------- counters ---------- */
    (function () {
        var els = $$("[data-count]");
        function run(el) {
            var end = parseFloat(el.getAttribute("data-count"));
            var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
            var suf = el.getAttribute("data-suffix") || "";
            var scale = dec ? Math.pow(10, dec) : 1;
            var target = end / scale;
            if (reduce) { el.textContent = (dec ? target.toFixed(dec) : fmt(target)) + suf; return; }
            var t0 = null, dur = 1800;
            function step(t) {
                if (!t0) t0 = t;
                var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3), v = target * e;
                el.textContent = (dec ? v.toFixed(dec) : fmt(Math.round(v))) + suf;
                if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        }
        if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
        var io = new IntersectionObserver(function (en) {
            en.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
        }, { threshold: 0.4 });
        els.forEach(function (e) { io.observe(e); });
    })();

    /* ---------- banner city rotator ---------- */
    (function () {
        var box = byId("lc-rotator");
        if (!box || reduce) return;
        var names = CITIES.map(function (c) { return c.city; });
        var i = 0;
        setInterval(function () {
            var s = box.firstElementChild;
            s.classList.add("out");
            setTimeout(function () {
                i = (i + 1) % names.length;
                s.textContent = names[i];
                s.classList.remove("out");
                s.classList.add("pre");
                void s.offsetWidth;
                s.classList.remove("pre");
            }, 450);
        }, 2400);
    })();

    /* ---------- USA dot map ---------- */
    /* coarse outline of the lower 48 as [lon, lat] */
    var US = [[-124.7,48.4],[-123.2,48.2],[-122.8,49],[-95.2,49],[-95.2,49.4],[-94.6,48.7],[-89.6,48],[-88,47.4],[-87.4,46.5],[-84.8,46.5],[-83,46],[-82.4,43],[-83.1,42.1],[-82.7,41.7],[-79,42.8],[-79,43.3],[-76.3,43.6],[-75,44.9],[-71.5,45],[-70.8,45.4],[-70,46.7],[-69.2,47.4],[-68.2,47.3],[-67.8,47],[-67.8,45.7],[-67,44.8],[-68.5,44.2],[-70.2,43.6],[-70.7,42.9],[-70.8,42.3],[-70,41.8],[-70.6,41.5],[-71.9,41.3],[-73.7,40.9],[-74,40.5],[-74,39.7],[-74.9,38.9],[-75.1,38.4],[-75.9,37.1],[-76,36.9],[-75.5,35.3],[-76.5,34.7],[-77.9,33.9],[-79,33.4],[-80.9,32],[-81.4,30.7],[-81.2,29.5],[-80.5,28],[-80,26.8],[-80.1,25.7],[-80.5,25.2],[-81.1,25.2],[-81.8,26.1],[-82.7,27.5],[-82.8,29],[-83.7,29.9],[-84.3,30],[-85.4,29.7],[-86.5,30.4],[-88,30.3],[-89.4,30.2],[-89.4,29],[-90.5,29.1],[-92,29.5],[-93.8,29.7],[-94.8,29.3],[-96.5,28.2],[-97.4,27.2],[-97.2,25.9],[-99.1,26.4],[-99.5,27.5],[-100.7,29.1],[-101.4,29.8],[-102.4,29.8],[-103.2,29],[-104.5,29.7],[-104.9,30.6],[-106.5,31.8],[-108.2,31.8],[-108.2,31.3],[-111.1,31.3],[-114.8,32.5],[-117.1,32.5],[-118.4,33.8],[-119.6,34.4],[-120.6,34.5],[-121.9,36.6],[-122.5,37.8],[-123.8,39.4],[-124.4,40.4],[-124.1,42],[-124.5,42.8],[-124.1,44],[-124,46.2]];
    var LON0 = -125, LON1 = -66.5, LAT0 = 49.8, LAT1 = 24.3;

    function inside(x, y) {
        var c = false;
        for (var i = 0, j = US.length - 1; i < US.length; j = i++) {
            var xi = US[i][0], yi = US[i][1], xj = US[j][0], yj = US[j][1];
            if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
        }
        return c;
    }
    function px(lon) { return (lon - LON0) / (LON1 - LON0) * 100; }
    function py(lat) { return (LAT0 - lat) / (LAT0 - LAT1) * 100; }

    var map = byId("lc-map"), canvas = byId("lc-canvas"), dots = [];

    function buildDots() {
        dots = [];
        var cols = 120, rows = Math.round(cols / 1.8);
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                var fx = (c + .5) / cols, fy = (r + .5) / rows;
                var lon = LON0 + fx * (LON1 - LON0), lat = LAT0 - fy * (LAT0 - LAT1);
                if (inside(lon, lat)) dots.push([fx, fy]);
            }
        }
    }
    var drawn = 0, raf = 0;
    function paint(progress) {
        if (!canvas || !map) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = map.clientWidth, h = map.clientHeight;
        if (!w || !h) return;
        canvas.width = w * dpr; canvas.height = h * dpr;
        var ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        var light = root.getAttribute("data-theme") === "light";
        var base = light ? "20,24,30" : "255,255,255";
        var rad = Math.max(1.1, w / 330);
        for (var i = 0; i < dots.length; i++) {
            var d = dots[i];
            var reveal = Math.min(Math.max(progress * 1.6 - d[0] * 0.6, 0), 1);
            if (reveal <= 0) continue;
            ctx.fillStyle = "rgba(" + base + "," + (0.16 * reveal + 0.04) + ")";
            ctx.beginPath(); ctx.arc(d[0] * w, d[1] * h, rad * (0.4 + 0.6 * reveal), 0, 6.283); ctx.fill();
        }
    }
    function animateMap() {
        if (reduce) { paint(1); drawn = 1; return; }
        var t0 = null;
        function step(t) {
            if (!t0) t0 = t;
            drawn = Math.min((t - t0) / 1600, 1);
            paint(drawn);
            if (drawn < 1) raf = requestAnimationFrame(step);
        }
        raf = requestAnimationFrame(step);
    }
    buildDots();
    if (map) {
        var started = false;
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (en, obs) {
                if (en[0].isIntersecting && !started) { started = true; animateMap(); obs.disconnect(); }
            }, { threshold: 0.2 }).observe(map);
        } else { started = true; animateMap(); }
        var rt;
        window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (started) paint(drawn || 1); }, 120); });
        new MutationObserver(function () { if (started) paint(drawn || 1); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    }

    /* ---------- finder ---------- */
    var listEl = byId("lc-list"), pinsEl = byId("lc-pins"), detailEl = byId("lc-detail"),
        emptyEl = byId("lc-empty"), chipsEl = byId("lc-vchips"), filterEl = byId("lc-filter");
    var state = { q: "", v: "all", sel: "ny" };

    function matches(c) {
        var q = state.q.trim().toLowerCase();
        var okQ = !q || (c.city + " " + c.state + " " + c.st + " " + c.zip + " " + c.area).toLowerCase().indexOf(q) > -1;
        var okV = state.v === "all" || c.v.indexOf(state.v) > -1;
        return okQ && okV;
    }

    function buildChips() {
        var items = [["all", "All", "fa-layer-group"]].concat(ALL.map(function (k) { return [k, VEH[k].label, VEH[k].icon]; }));
        chipsEl.innerHTML = items.map(function (it) {
            return '<button type="button" class="lc-vchip' + (it[0] === state.v ? " active" : "") + '" data-v="' + it[0] + '"><i class="fa-solid ' + it[2] + '"></i>' + it[1] + "</button>";
        }).join("");
    }
    function buildPins() {
        pinsEl.innerHTML = CITIES.map(function (c) {
            return '<button type="button" class="lc-pin" data-id="' + c.id + '" style="left:' + px(c.lon).toFixed(2) + "%;top:" + py(c.lat).toFixed(2) + '%" aria-label="' + c.city + '"><span>' + c.city + "</span></button>";
        }).join("");
    }
    function renderList() {
        var shown = CITIES.filter(matches);
        listEl.innerHTML = shown.map(function (c) {
            return '<li><button type="button" class="lc-row' + (c.id === state.sel ? " active" : "") + '" data-id="' + c.id + '">' +
                '<span class="lc-row-img"><img data-photo="' + c.photo + '" alt=""></span>' +
                "<span><strong>" + c.city + ", " + c.st + "</strong><small>" + c.area + "</small></span>" +
                '<span class="lc-row-n">' + fmt(free(c)) + "<br><small>free bays</small></span></button></li>";
        }).join("");
        emptyEl.hidden = shown.length > 0;
        photos(listEl);
        $$(".lc-pin", pinsEl).forEach(function (p) {
            var c = CITIES.filter(function (x) { return x.id === p.getAttribute("data-id"); })[0];
            p.classList.toggle("dim", !matches(c));
            p.classList.toggle("active", c.id === state.sel);
        });
    }
    function renderDetail() {
        var c = CITIES.filter(function (x) { return x.id === state.sel; })[0];
        if (!c) return;
        detailEl.style.animation = "none"; void detailEl.offsetWidth; detailEl.style.animation = "";
        detailEl.innerHTML =
            '<div class="lc-detail-img"><img data-photo="' + c.photo + '" alt="SPOTLY facility in ' + c.city + '"></div>' +
            "<div><h3>" + c.city + ", " + c.state + "</h3>" +
            '<p class="lc-detail-addr"><i class="fa-solid fa-location-dot"></i>' + c.addr + ", " + c.area + " " + c.zip + "</p>" +
            '<div class="lc-detail-meta"><span><b>Open</b> 24 / 7</span><span><b>' + fmt(c.cap) + "</b> bays</span><span><b>" + fmt(free(c)) + "</b> free now</span><span>" + c.tel + "</span></div>" +
            '<div class="lc-vicons">' + c.v.map(function (k) { return '<span class="lc-vi" title="' + VEH[k].label + '"><i class="fa-solid ' + VEH[k].icon + '"></i></span>'; }).join("") + "</div>" +
            '<div class="lc-detail-foot"><strong>$' + c.from + "<small> /mo from</small></strong>" +
            '<a class="lc-btn lc-btn-primary" href="parking%20plans.html">Reserve a bay <i class="fa-solid fa-arrow-right"></i></a></div></div>';
        photos(detailEl);
    }
    function select(id, scroll) {
        state.sel = id; renderList(); renderDetail();
        if (scroll) {
            var row = listEl.querySelector('.lc-row[data-id="' + id + '"]');
            if (row && listEl.scrollHeight > listEl.clientHeight) listEl.scrollTo({ top: row.offsetTop - 80, behavior: "smooth" });
        }
    }

    if (listEl) {
        buildChips(); buildPins(); renderList(); renderDetail();
        listEl.addEventListener("click", function (e) { var b = e.target.closest(".lc-row"); if (b) select(b.getAttribute("data-id")); });
        pinsEl.addEventListener("click", function (e) { var b = e.target.closest(".lc-pin"); if (b) select(b.getAttribute("data-id"), true); });
        chipsEl.addEventListener("click", function (e) {
            var b = e.target.closest(".lc-vchip"); if (!b) return;
            state.v = b.getAttribute("data-v");
            $$(".lc-vchip", chipsEl).forEach(function (x) { x.classList.toggle("active", x === b); });
            renderList();
        });
        filterEl.addEventListener("input", function () { state.q = filterEl.value; renderList(); });
    }

    /* ---------- banner search -> finder ---------- */
    var form = byId("lc-search");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var q = byId("lc-q").value;
            state.q = q; state.v = "all"; filterEl.value = q;
            buildChips(); renderList();
            var first = CITIES.filter(matches)[0];
            if (first) select(first.id, true);
            byId("lc-finder").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        });
    }

    /* ---------- featured cards ---------- */
    var cardsEl = byId("lc-cards"), tabsEl = byId("lc-ftabs"), fFilter = "all";
    function fMatch(c) {
        if (fFilter === "all") return true;
        if (fFilter === "light") return c.v.indexOf("bike") > -1 || c.v.indexOf("cycle") > -1;
        if (fFilter === "car") return c.v.indexOf("car") > -1;
        return c.v.indexOf("van") > -1 || c.v.indexOf("truck") > -1 || c.v.indexOf("lorry") > -1;
    }
    function renderCards() {
        var shown = CITIES.filter(function (c) { return (FEATURED.indexOf(c.id) > -1 || fFilter !== "all") && fMatch(c); });
        if (fFilter === "all") shown = CITIES.filter(function (c) { return FEATURED.indexOf(c.id) > -1; });
        cardsEl.innerHTML = shown.map(function (c, i) {
            var near = c.used > 90 ? "Almost full" : "Open 24/7";
            return '<article class="lc-card" style="--d:' + (i * 0.07).toFixed(2) + 's">' +
                '<div class="lc-card-img"><img data-photo="' + c.photo + '" alt="SPOTLY facility in ' + c.city + '">' +
                '<span class="lc-badge"><span class="lc-live"></span>' + near + '</span><span class="lc-state">' + c.st + "</span></div>" +
                '<div class="lc-card-body"><h3>' + c.city + "<small>" + c.area + "</small></h3>" +
                '<p class="lc-addr"><i class="fa-solid fa-location-dot"></i>' + c.addr + ", " + c.city + ", " + c.st + " " + c.zip + "</p>" +
                '<div class="lc-vicons">' + c.v.map(function (k) { return '<span class="lc-vi" title="' + VEH[k].label + '"><i class="fa-solid ' + VEH[k].icon + '"></i></span>'; }).join("") + "</div>" +
                '<div class="lc-cap"><div class="lc-cap-top"><span>Occupancy</span><b>' + c.used + '%</b></div><div class="lc-bar"><i data-w="' + c.used + '"></i></div></div>' +
                '<div class="lc-card-foot"><div><strong>$' + c.from + "</strong><small> /month</small></div>" +
                '<a class="lc-go" href="parking%20plans.html" aria-label="View ' + c.city + ' plans"><i class="fa-solid fa-arrow-right"></i></a></div></div></article>';
        }).join("");
        photos(cardsEl);
        requestAnimationFrame(function () {
            $$(".lc-bar i", cardsEl).forEach(function (b) { b.style.width = b.getAttribute("data-w") + "%"; });
        });
    }
    if (cardsEl) {
        var cardsStarted = false;
        function startCards() { if (cardsStarted) return; cardsStarted = true; renderCards(); }
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { startCards(); o.disconnect(); } }, { rootMargin: "0px 0px 200px 0px" }).observe(cardsEl);
        } else { startCards(); }
        cardsEl.style.minHeight = "200px";
        tabsEl.addEventListener("click", function (e) {
            var b = e.target.closest(".lc-tab"); if (!b) return;
            fFilter = b.getAttribute("data-f");
            $$(".lc-tab", tabsEl).forEach(function (x) { x.classList.toggle("active", x === b); });
            cardsStarted = true; renderCards();
        });
    }

    /* ---------- vehicle accordion ---------- */
    (function () {
        var acc = byId("lc-acc"); if (!acc) return;
        var pans = $$(".lc-pan", acc);
        function open(p) {
            pans.forEach(function (x) { var on = x === p; x.classList.toggle("active", on); x.setAttribute("aria-expanded", String(on)); });
        }
        var canHover = window.matchMedia("(hover: hover) and (min-width: 768px)").matches;
        pans.forEach(function (p) {
            p.addEventListener("click", function () { open(p); });
            if (canHover) p.addEventListener("mouseenter", function () { open(p); });
        });
        /* gentle auto-play until the visitor interacts */
        if (reduce) return;
        var idx = 0, auto = null, touched = false;
        function stop() { touched = true; clearInterval(auto); }
        acc.addEventListener("pointerdown", stop); acc.addEventListener("mouseenter", stop);
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (en) {
                if (en[0].isIntersecting && !touched && !auto) {
                    auto = setInterval(function () { idx = (idx + 1) % pans.length; open(pans[idx]); }, 3200);
                } else if (!en[0].isIntersecting) { clearInterval(auto); auto = null; }
            }, { threshold: 0.4 }).observe(acc);
        }
    })();

    /* ---------- footer year (in case the shared script missed it) ---------- */
    var y = byId("current-year"); if (y && !y.textContent) y.textContent = new Date().getFullYear();
})();

})();

/* === main.js === */
(function () {
/**
 * SPOTLY - Main Interactive Controller
 * Theme (Dark/Light), RTL Globe Toggle, Modals, Mobile Drawer, Toast Notifications
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initRTL();
  initHeaderScroll();
  initMobileNav();
  initAuthModal();
  initCounterAnimations();
});

/* ==========================================================================
   Theme Controller (Dark / Light Mode)
   ========================================================================== */
function initTheme() {
  const savedTheme = (() => {
    try { return localStorage.getItem('spotly_theme'); } catch (e) { return null; }
  })();
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#FFFFFF' : '#131313');
  document.querySelectorAll('.theme-icon').forEach(icon => {
    icon.setAttribute('aria-hidden', 'true');
  });
}

/* ==========================================================================
   RTL direction is controlled once by the shared SpotlyRTL controller.
   This function only restores the saved direction for legacy page elements.
   ========================================================================== */
function initRTL() {
  let savedRTL = 'ltr';
  try { savedRTL = localStorage.getItem('spotly_direction') || 'ltr'; } catch (e) {}
  document.documentElement.setAttribute('dir', savedRTL === 'rtl' ? 'rtl' : 'ltr');
}

/* ==========================================================================
   Header Scroll Backdrop Effect
   ========================================================================== */
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });
}

/* ==========================================================================
   Mobile Navigation Drawer
   ========================================================================== */
function initMobileNav() {
  const openBtn = document.querySelector('.mobile-nav-toggle');
  const closeBtn = document.querySelector('.mobile-drawer-close');
  const drawer = document.querySelector('.mobile-nav-drawer');
  const backdrop = document.querySelector('.mobile-nav-backdrop');

  if (!openBtn || !drawer || !backdrop) return;

  const openDrawer = () => {
    drawer.classList.add('open');
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    document.body.style.overflow = '';
  };

  openBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
}

/* ==========================================================================
   Universal Auth Modal (Login / Signup)
   ========================================================================== */
function initAuthModal() {
  const loginBtns = document.querySelectorAll('.btn-open-login');
  const modalOverlay = document.getElementById('authModalOverlay');
  const closeBtn = document.getElementById('authModalClose');

  if (!modalOverlay) return;

  loginBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      modalOverlay.classList.add('active');
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      modalOverlay.classList.remove('active');
    });
  }

  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) {
      modalOverlay.classList.remove('active');
    }
  });

  // Tab switching inside Auth Modal
  const tabBtns = modalOverlay.querySelectorAll('.auth-tab-btn');
  const forms = modalOverlay.querySelectorAll('.auth-form-view');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      forms.forEach(f => f.style.display = 'none');

      btn.classList.add('active');
      const targetForm = modalOverlay.querySelector(`#${btn.dataset.target}`);
      if (targetForm) targetForm.style.display = 'block';
    });
  });

  // Form Submission simulation
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const role = document.getElementById('loginRoleSelect')?.value || 'customer';
      showToast('Authenticating credentials...', '🔒');
      setTimeout(() => {
        modalOverlay.classList.remove('active');
        showToast('Login successful! Welcome back.', '✅');
        if (role === 'admin') {
          window.location.href = 'admin-dashboard.html';
        } else {
          window.location.href = 'user-dashboard.html';
        }
      }, 900);
    });
  }

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      showToast('Creating your SPOTLY account...', '✨');
      setTimeout(() => {
        modalOverlay.classList.remove('active');
        showToast('Account created successfully! Welcome to SPOTLY.', '🎉');
        window.location.href = 'user-dashboard.html';
      }, 1000);
    });
  }
}

/* ==========================================================================
   Toast Notification Generator
   ========================================================================== */
const TOAST_ICONS = {"lock": "<rect x=\"4\" y=\"11\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/>", "mail": "<rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><path d=\"m22 7-8.99 5.7a2 2 0 0 1-2.02 0L2 7\"/>", "moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>", "wrench": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z\"/>", "alert": "<path d=\"m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z\"/><path d=\"M12 9v4M12 17h.01\"/>", "pin": "<path d=\"M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>", "ok": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>", "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20\"/>", "bell": "<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/><path d=\"M10.3 21a1.9 1.9 0 0 0 3.4 0\"/>"};
const TOAST_MAP = {"🚧": "lock", "🔒": "lock", "🛠️": "wrench", "⚠️": "alert", "📍": "pin", "🎉": "ok", "🌙": "moon", "☀️": "sun", "🌐": "globe", "✨": "ok", "🔔": "bell", "✉️": "mail", "mail": "mail", "lock": "lock"};
function toastIcon(k) {
  const n = TOAST_MAP[k] || (TOAST_ICONS[k] ? k : 'bell');
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TOAST_ICONS[n] + '</svg>';
}
function showToast(message, icon = 'bell') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span class="toast-icon" style="display:grid;place-items:center;color:var(--primary-orange);">${toastIcon(icon)}</span>
    <span class="toast-msg">${message}</span>
  `;

  container.appendChild(toast);

  // Trigger show
  setTimeout(() => toast.classList.add('show'), 20);

  // Auto remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3800);
}

/* ==========================================================================
   Animated Number Counters
   ========================================================================== */
function initCounterAnimations() {
  const counters = document.querySelectorAll('.animate-counter');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const counter = entry.target;
        const target = parseInt(counter.getAttribute('data-target'), 10);
        let count = 0;
        const step = Math.max(1, Math.ceil(target / 45));

        const updateTimer = setInterval(() => {
          count += step;
          if (count >= target) {
            counter.innerText = target.toLocaleString() + (counter.getAttribute('data-suffix') || '');
            clearInterval(updateTimer);
          } else {
            counter.innerText = count.toLocaleString() + (counter.getAttribute('data-suffix') || '');
          }
        }, 25);

        observer.unobserve(counter);
      }
    });
  }, { threshold: 0.2 });

  counters.forEach(c => observer.observe(c));
}

})();

/* === legacy-dashboard.js === */
(function () {
/**
 * SPOTLY - Customer Dashboard Logic
 * Interactive Slot Reservation Matrix, Pricing Calculator, Receipt Generator
 */

document.addEventListener('DOMContentLoaded', () => {
  initSlotMatrix();
  initFloorSelector();
  initReceiptModal();
  initPricingCalculator();
});

/* Default Selected Slot State */
let currentBooking = {
  slotId: 'A-08',
  floor: 'Floor 1 (Ground Hub)',
  type: 'Standard Covered',
  ratePerHour: 4.50,
  hours: 4,
  evCharging: false,
  vehiclePlate: 'NY-894-KLP',
  taxRate: 0.08
};

function calculateTotal() {
  const base = currentBooking.ratePerHour * currentBooking.hours;
  const evFee = currentBooking.evCharging ? 12.00 : 0.00;
  const subtotal = base + evFee;
  const tax = subtotal * currentBooking.taxRate;
  const total = subtotal + tax;

  return {
    subtotal: subtotal.toFixed(2),
    tax: tax.toFixed(2),
    total: total.toFixed(2)
  };
}

function updateSidebarUI() {
  const slotDisplay = document.getElementById('selectedSlotId');
  const floorDisplay = document.getElementById('selectedSlotFloor');
  const typeDisplay = document.getElementById('selectedSlotType');
  const subtotalDisplay = document.getElementById('summarySubtotal');
  const taxDisplay = document.getElementById('summaryTax');
  const totalDisplay = document.getElementById('summaryTotal');

  if (slotDisplay) slotDisplay.innerText = `Bay ${currentBooking.slotId}`;
  if (floorDisplay) floorDisplay.innerText = currentBooking.floor;
  if (typeDisplay) typeDisplay.innerText = currentBooking.type;

  const amounts = calculateTotal();
  if (subtotalDisplay) subtotalDisplay.innerText = `$${amounts.subtotal}`;
  if (taxDisplay) taxDisplay.innerText = `$${amounts.tax}`;
  if (totalDisplay) totalDisplay.innerText = `$${amounts.total}`;
}

/* ==========================================================================
   Slot Matrix Selection
   ========================================================================== */
function initSlotMatrix() {
  const slots = document.querySelectorAll('.bay-slot');
  if (!slots.length) return;

  slots.forEach(slot => {
    slot.addEventListener('click', () => {
      if (slot.classList.contains('occupied')) {
        if (typeof showToast === 'function') {
          showToast('This bay is currently occupied by another vehicle.', '⚠️');
        }
        return;
      }

      slots.forEach(s => s.classList.remove('selected'));
      slot.classList.add('selected');

      const slotId = slot.dataset.slotId || 'A-01';
      const rate = parseFloat(slot.dataset.rate) || 4.50;
      const type = slot.dataset.type || 'Standard Bay';

      currentBooking.slotId = slotId;
      currentBooking.ratePerHour = rate;
      currentBooking.type = type;

      updateSidebarUI();

      if (typeof showToast === 'function') {
        showToast(`Selected Bay ${slotId} ($${rate.toFixed(2)}/hr)`, '📍');
      }
    });
  });

  // Duration Slider / Input
  const durationInput = document.getElementById('bookingDuration');
  if (durationInput) {
    durationInput.addEventListener('input', (e) => {
      currentBooking.hours = parseInt(e.target.value, 10) || 1;
      const hoursLbl = document.getElementById('bookingDurationVal');
      if (hoursLbl) hoursLbl.innerText = `${currentBooking.hours} Hours`;
      updateSidebarUI();
    });
  }

  // EV Add-on checkbox
  const evCheckbox = document.getElementById('addonEvCharging');
  if (evCheckbox) {
    evCheckbox.addEventListener('change', (e) => {
      currentBooking.evCharging = e.target.checked;
      updateSidebarUI();
    });
  }

  // Confirm Reservation Button
  const confirmBtn = document.getElementById('btnConfirmReservation');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      const amounts = calculateTotal();
      if (typeof showToast === 'function') {
        showToast(`Slot ${currentBooking.slotId} reserved! Gate Pass ready.`, '🎉');
      }
      openReceiptModal({
        invoiceId: 'INV-2026-' + Math.floor(1000 + Math.random() * 9000),
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        plate: currentBooking.vehiclePlate,
        slot: currentBooking.slotId,
        duration: `${currentBooking.hours} Hours`,
        subtotal: `$${amounts.subtotal}`,
        tax: `$${amounts.tax}`,
        total: `$${amounts.total}`
      });
    });
  }
}

/* ==========================================================================
   Floor Level Tabs
   ========================================================================== */
function initFloorSelector() {
  const floorBtns = document.querySelectorAll('.floor-btn');
  const floorGrids = document.querySelectorAll('.floor-slot-grid');

  floorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      floorBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetFloor = btn.dataset.floor;
      currentBooking.floor = btn.innerText;
      updateSidebarUI();

      floorGrids.forEach(grid => {
        if (grid.dataset.floor === targetFloor) {
          grid.style.display = 'grid';
        } else {
          grid.style.display = 'none';
        }
      });
    });
  });
}

/* ==========================================================================
   Receipt & Invoice Modal
   ========================================================================== */
function initReceiptModal() {
  const receiptOverlay = document.getElementById('receiptModalOverlay');
  const closeBtn = document.getElementById('receiptModalClose');
  const printBtn = document.getElementById('btnPrintReceipt');

  if (!receiptOverlay) return;

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      receiptOverlay.classList.remove('active');
    });
  }

  receiptOverlay.addEventListener('click', (e) => {
    if (e.target === receiptOverlay) {
      receiptOverlay.classList.remove('active');
    }
  });

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // Trigger buttons from booking tables
  const viewReceiptBtns = document.querySelectorAll('.btn-view-receipt');
  viewReceiptBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      openReceiptModal({
        invoiceId: btn.dataset.inv || 'INV-2026-9842',
        date: btn.dataset.date || 'Nov 24, 2026',
        plate: btn.dataset.plate || 'NY-894-KLP',
        slot: btn.dataset.slot || 'Bay B-14',
        duration: btn.dataset.duration || '6 Hours',
        subtotal: btn.dataset.subtotal || '$27.00',
        tax: btn.dataset.tax || '$2.16',
        total: btn.dataset.total || '$29.16'
      });
    });
  });
}

function openReceiptModal(data) {
  const receiptOverlay = document.getElementById('receiptModalOverlay');
  if (!receiptOverlay) return;

  const invIdEl = document.getElementById('recInvoiceId');
  const dateEl = document.getElementById('recDate');
  const plateEl = document.getElementById('recPlate');
  const slotEl = document.getElementById('recSlot');
  const durEl = document.getElementById('recDuration');
  const subtotalEl = document.getElementById('recSubtotal');
  const taxEl = document.getElementById('recTax');
  const totalEl = document.getElementById('recTotal');

  if (invIdEl) invIdEl.innerText = data.invoiceId;
  if (dateEl) dateEl.innerText = data.date;
  if (plateEl) plateEl.innerText = data.plate;
  if (slotEl) slotEl.innerText = data.slot;
  if (durEl) durEl.innerText = data.duration;
  if (subtotalEl) subtotalEl.innerText = data.subtotal;
  if (taxEl) taxEl.innerText = data.tax;
  if (totalEl) totalEl.innerText = data.total;

  receiptOverlay.classList.add('active');
}

/* ==========================================================================
   Interactive Pricing Calculator (Pricing Page)
   ========================================================================== */
function initPricingCalculator() {
  const calcType = document.getElementById('calcVehicleType');
  const calcDuration = document.getElementById('calcDurationSlider');
  const calcDurationLabel = document.getElementById('calcDurationValue');
  const calcValet = document.getElementById('calcValetCheck');
  const calcDetail = document.getElementById('calcDetailCheck');
  const calcOutput = document.getElementById('calcOutputTotal');

  if (!calcDuration || !calcOutput) return;

  function updateCalc() {
    const hours = parseInt(calcDuration.value, 10);
    if (calcDurationLabel) calcDurationLabel.innerText = `${hours} Hours`;

    let baseRate = 5.00;
    if (calcType) {
      if (calcType.value === 'suv') baseRate = 7.00;
      if (calcType.value === 'luxury') baseRate = 12.00;
      if (calcType.value === 'rv') baseRate = 16.00;
    }

    let total = baseRate * hours;
    if (calcValet && calcValet.checked) total += 15.00;
    if (calcDetail && calcDetail.checked) total += 35.00;

    calcOutput.innerText = `$${total.toFixed(2)}`;
  }

  if (calcType) calcType.addEventListener('change', updateCalc);
  calcDuration.addEventListener('input', updateCalc);
  if (calcValet) calcValet.addEventListener('change', updateCalc);
  if (calcDetail) calcDetail.addEventListener('change', updateCalc);

  updateCalc();
}

})();

/* === dashboard.js === */
(function () {
/* =========================================
   SPOTLY - DASHBOARD LOGIC (Customer + Admin)
   Load with `defer` on pages/user-dashboard.html and
   pages/admin-dashboard.html (after script.js).

   Sections
     1. helpers
     2. shared UI  (session, dropdowns, theme, language/RTL, sidebar, views, search)
     3. customer dashboard
     4. admin dashboard

   Demo data is stored in localStorage (spotly-cdata / spotly-adata).
   Replace the store()/save() calls with your API when the backend is ready.
   Signed-in user is read from localStorage "spotly-user":
     { "name": "Jane Doe", "role": "customer" | "admin" }
========================================= */
(function () {
    "use strict";

    var dash = document.querySelector(".dash");
    if (!dash) return;

    var ROLE = dash.getAttribute("data-role");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* =====================================================
       1. HELPERS
    ===================================================== */
    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }

    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    var usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
    function money(n) { return usd.format(n); }
    function r2(n) { return Math.round(n * 100) / 100; }

    function iso(d) {
        var m = d.getMonth() + 1, day = d.getDate();
        return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
    }
    function dayOffset(n) { var d = new Date(); d.setDate(d.getDate() + n); return iso(d); }
    function fmtDate(s) {
        var d = new Date(s + "T00:00:00");
        return isNaN(d) ? s : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
    }

    function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
    function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
    function store(key, seed) { var v = load(key); if (v) return v; v = seed(); save(key, v); return v; }

    function hash(s) {
        var h = 2166136261;
        for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
        return h >>> 0;
    }

    function download(name, mime, text) {
        var url = URL.createObjectURL(new Blob([text], { type: mime }));
        var a = document.createElement("a");
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    function countTo(el, to, f) {
        if (!el) return;
        f = f || function (v) { return String(Math.round(v)); };
        if (reduce || !to) { el.textContent = f(to); return; }
        var t0 = performance.now(), dur = 800;
        (function step(t) {
            var p = Math.min(1, (t - t0) / dur);
            el.textContent = f(to * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    }

    function pill(status) {
        var map = {
            Confirmed: "ok", Active: "ok", Completed: "ok", Paid: "ok", Upcoming: "ok",
            Pending: "wait", Paused: "wait",
            Cancelled: "bad", Refunded: "bad", Rejected: "bad", Inactive: "bad"
        };
        return '<span class="st ' + (map[status] || "wait") + '">' + esc(status) + "</span>";
    }

    /* ---------- toast ---------- */
    var toasts = document.createElement("div");
    toasts.className = "toasts";
    toasts.setAttribute("role", "status");
    toasts.setAttribute("aria-live", "polite");
    dash.appendChild(toasts);

    function toast(msg, isErr) {
        var t = document.createElement("div");
        t.className = "toast" + (isErr ? " err" : "");
        t.innerHTML = '<i class="fa-solid ' + (isErr ? "fa-circle-exclamation" : "fa-circle-check") + '"></i><span>' + esc(msg) + "</span>";
        toasts.appendChild(t);
        setTimeout(function () {
            t.style.transition = "opacity .3s, transform .3s";
            t.style.opacity = "0"; t.style.transform = "translateY(8px)";
            setTimeout(function () { t.remove(); }, 320);
        }, 3200);
    }

    /* ---------- modal ---------- */
    var closeModal = function () {};
    function modal(html, mount) {
        closeModal();
        var wrap = document.createElement("div");
        wrap.className = "mdl";
        wrap.innerHTML = '<div class="mdl-box" role="dialog" aria-modal="true">' + html + "</div>";
        dash.appendChild(wrap);
        var prev = document.activeElement;
        closeModal = function () {
            wrap.remove();
            closeModal = function () {};
            if (prev && prev.focus) prev.focus();
        };
        wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closeModal(); });
        $$("[data-close]", wrap).forEach(function (b) { b.addEventListener("click", closeModal); });
        var first = $("input, select, button", wrap);
        if (first) first.focus();
        if (mount) mount(wrap);
        return wrap;
    }

    function confirmBox(title, text, okLabel, onOk) {
        modal(
            "<h3>" + esc(title) + '</h3><p class="sub">' + esc(text) + "</p>" +
            '<div class="mdl-act"><button class="btn btn-o btn-sm" data-close>Keep it</button>' +
            '<button class="btn btn-d btn-sm" data-ok>' + esc(okLabel) + "</button></div>",
            function (w) { $("[data-ok]", w).addEventListener("click", function () { closeModal(); onOk(); }); }
        );
    }

    /* =====================================================
       2. SHARED UI
    ===================================================== */

    /* ---------- session / user ---------- */
    function session() { var u = load("spotly-user"); return u && u.name ? u : null; }

    function paintUser() {
        var u = session();
        var name = u ? u.name : "Guest";
        $$("[data-user-name]").forEach(function (el) { el.textContent = name; });
        $$("[data-user-ini]").forEach(function (el) { el.textContent = name.charAt(0).toUpperCase(); });
        $$("[data-user-role]").forEach(function (el) {
            el.textContent = u ? (u.role === "admin" ? "Administrator" : "Customer") : "Not signed in";
        });
        $$("[data-signed-in]").forEach(function (el) { el.hidden = !u; });
        $$("[data-signed-out]").forEach(function (el) { el.hidden = !!u; });
    }

    document.addEventListener("click", function (e) {
        if (!e.target.closest("[data-logout]")) return;
        try { localStorage.removeItem("spotly-user"); } catch (err) {}
        paintUser();
        window.location.href = "login.html";
    });

    /* ---------- dropdowns ---------- */
    function closeDD(d) {
        d.classList.remove("open");
        var t = $(".dd-t", d);
        if (t) t.setAttribute("aria-expanded", "false");
    }
    document.addEventListener("click", function (e) {
        var t = e.target.closest(".dd-t");
        var own = t ? t.closest(".dd") : null;
        $$(".dd.open").forEach(function (d) { if (d !== own) closeDD(d); });
        if (own) {
            var open = !own.classList.contains("open");
            own.classList.toggle("open", open);
            t.setAttribute("aria-expanded", open ? "true" : "false");
        }
    });

    /* ---------- theme ---------- */
    document.addEventListener("click", function (e) {
        if (!e.target.closest(".th-btn")) return;
        var root = document.documentElement;
        var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("spotly_theme", next); } catch (err) {}
        var meta = $('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", next === "light" ? "#F6F4F0" : "#131313");
        document.dispatchEvent(new CustomEvent("spotly:themechange", { detail: { theme: next } }));
    });

    /* ---------- language / RTL ---------- */
    document.addEventListener("click", function (e) {
        var b = e.target.closest("[data-lang]");
        if (!b) return;
        var lang = b.getAttribute("data-lang");
        var dir = lang === "en" ? "ltr" : "rtl";
        var root = document.documentElement;
        root.setAttribute("lang", lang);
        root.setAttribute("dir", dir);
        try { localStorage.setItem("spotly-lang", lang); localStorage.setItem("spotly_direction", dir); } catch (err) {}
        if (window.SpotlyRTL && window.SpotlyRTL.sync) window.SpotlyRTL.sync();
        var dd = b.closest(".dd"); if (dd) closeDD(dd);
    });

    /* ---------- sidebar (mobile / tablet) ---------- */
    function sideOpen(state) { document.body.classList.toggle("side-open", state); }
    document.addEventListener("click", function (e) {
        if (e.target.closest(".side-tg")) sideOpen(!document.body.classList.contains("side-open"));
        else if (e.target.id === "scrim") sideOpen(false);
    });
    document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        sideOpen(false); closeModal(); $$(".dd.open").forEach(closeDD);
    });

    /* ---------- views (hash router) ---------- */
    var query = "";
    function applyFilter() {
        var v = $(".view.is-on");
        if (!v) return;
        var q = query.trim().toLowerCase();
        $$("tbody tr, .item", v).forEach(function (r) {
            r.hidden = !!q && r.textContent.toLowerCase().indexOf(q) < 0;
        });
    }

    function show(name) {
        var v = $("#v-" + name);
        if (!v) { name = "overview"; v = $("#v-overview"); }
        $$(".view").forEach(function (x) { x.classList.toggle("is-on", x === v); });
        $$(".side-l[data-view]").forEach(function (a) {
            var on = a.getAttribute("data-view") === name;
            a.classList.toggle("on", on);
            if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
        });
        var link = $('.side-l[data-view="' + name + '"]');
        var title = $("#view-title");
        if (title && link) title.textContent = link.textContent.trim();
        query = "";
        $$(".search .inp, #bk-q, #pay-q").forEach(function (i) { i.value = ""; });
        applyFilter();
        sideOpen(false);
        window.scrollTo(0, 0);
    }

    function go(name) {
        if (location.hash === "#" + name) show(name); else location.hash = name;
    }

    document.addEventListener("click", function (e) {
        var t = e.target.closest("[data-view]");
        if (t) { e.preventDefault(); go(t.getAttribute("data-view")); return; }
        var a = e.target.closest('a[href="#"]');
        if (a) e.preventDefault();
    });
    window.addEventListener("hashchange", function () { show(location.hash.slice(1) || "overview"); });

    document.addEventListener("input", function (e) {
        var i = e.target;
        if (!i.matches || !i.matches(".search .inp, #bk-q, #pay-q")) return;
        query = i.value;
        $$(".search .inp, #bk-q, #pay-q").forEach(function (o) { if (o !== i) o.value = query; });
        applyFilter();
    });

    /* ---------- SVG charts ---------- */
    var NS = "http://www.w3.org/2000/svg";
    function svgEl(n, a, txt) {
        var e = document.createElementNS(NS, n);
        for (var k in a) e.setAttribute(k, a[k]);
        if (txt != null) e.textContent = txt;
        return e;
    }
    function niceMax(m) {
        var p = Math.pow(10, Math.floor(Math.log(m || 1) / Math.LN10));
        var n = m / p, steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
        for (var i = 0; i < steps.length; i++) if (n <= steps[i]) return steps[i] * p;
        return 10 * p;
    }
    function drawChart(svg, labels, vals, type, tip) {
        if (!svg) return;
        var W = 600, H = 260, L = 42, R = 14, T = 14, B = 30;
        var iw = W - L - R, ih = H - T - B, n = vals.length;
        var max = niceMax(Math.max.apply(null, vals));
        var y = function (v) { return T + ih * (1 - v / max); };
        svg.innerHTML = "";
        svg.setAttribute("viewBox", "0 0 " + W + " " + H);

        for (var g = 0; g <= 4; g++) {
            var gy = T + ih * g / 4;
            svg.appendChild(svgEl("line", { x1: L, x2: W - R, y1: gy, y2: gy, "class": "gl" }));
            svg.appendChild(svgEl("text", { x: L - 8, y: gy + 4, "text-anchor": "end" }, String(Math.round(max * (1 - g / 4) * 10) / 10)));
        }

        if (type === "bar") {
            var step = iw / n, bw = Math.min(34, step * 0.55);
            vals.forEach(function (v, i) {
                var cx = L + step * i + step / 2, h = ih * v / max;
                var r = svgEl("rect", { x: cx - bw / 2, y: T + ih - h, width: bw, height: h, rx: 6, "class": "bar" });
                r.style.animationDelay = (i * 60) + "ms";
                r.appendChild(svgEl("title", {}, labels[i] + ": " + tip(v)));
                svg.appendChild(r);
                svg.appendChild(svgEl("text", { x: cx, y: H - 9, "text-anchor": "middle" }, labels[i]));
            });
            return;
        }

        var x = function (i) { return L + i * iw / (n - 1); };
        var d = "M" + x(0) + " " + y(vals[0]);
        for (var i = 1; i < n; i++) {
            var mx = (x(i - 1) + x(i)) / 2;
            d += " C" + mx + " " + y(vals[i - 1]) + " " + mx + " " + y(vals[i]) + " " + x(i) + " " + y(vals[i]);
        }
        var gid = (svg.id || "c") + "-grad";
        var defs = svgEl("defs", {});
        var lg = svgEl("linearGradient", { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
        var s1 = svgEl("stop", { offset: "0%" }); s1.style.stopColor = "var(--ac)"; s1.style.stopOpacity = "0.32";
        var s2 = svgEl("stop", { offset: "100%" }); s2.style.stopColor = "var(--ac)"; s2.style.stopOpacity = "0";
        lg.appendChild(s1); lg.appendChild(s2); defs.appendChild(lg); svg.appendChild(defs);
        svg.appendChild(svgEl("path", { d: d + " L" + x(n - 1) + " " + (T + ih) + " L" + x(0) + " " + (T + ih) + " Z", fill: "url(#" + gid + ")" }));
        var line = svgEl("path", { d: d, "class": "ln" });
        svg.appendChild(line);
        vals.forEach(function (v, i) {
            var c = svgEl("circle", { cx: x(i), cy: y(v), r: 4.5, "class": "pt" });
            c.appendChild(svgEl("title", {}, labels[i] + ": " + tip(v)));
            svg.appendChild(c);
            svg.appendChild(svgEl("text", { x: x(i), y: H - 9, "text-anchor": "middle" }, labels[i]));
        });
        if (!reduce) {
            try {
                var len = line.getTotalLength();
                line.style.strokeDasharray = len;
                line.style.strokeDashoffset = len;
                line.getBoundingClientRect();
                line.style.transition = "stroke-dashoffset 1.3s ease";
                line.style.strokeDashoffset = 0;
            } catch (e) {}
        }
    }

    function growBars(root) {
        requestAnimationFrame(function () {
            $$("[data-w]", root).forEach(function (b) { b.style.width = b.getAttribute("data-w") + "%"; });
        });
    }

    /* =====================================================
       3. CUSTOMER DASHBOARD
    ===================================================== */
    function customer() {
        var RATE = { Car: 4, Bike: 2, SUV: 5, EV: 5.5, Truck: 8 };
        var ZONEX = { "Downtown Hub": 1, "Airport Plaza": 1.2, "Harbor Park": 0.9, "Business Park": 1, "Vault Storage": 1.5, "Riverside Moto": 0.7 };
        var PLANS = { Standard: 89, Premium: 149, Vault: 219 };
        var TAX = 0.08;

        function price(veh, zone, hrs) {
            var hr = (RATE[veh] || 4) * (ZONEX[zone] || 1);
            var raw = hr * hrs;
            var cap = hr * 10 * Math.ceil(hrs / 24);       /* daily cap = 10 hours */
            var sub = Math.min(raw, cap);
            return { hr: hr, sub: r2(sub), capped: cap < raw, tax: r2(sub * TAX), total: r2(sub * (1 + TAX)) };
        }

        function seed() {
            function R(id, zone, slot, veh, off, time, hrs, status) {
                return { id: id, zone: zone, slot: slot, vehicle: veh, date: dayOffset(off), time: time, hrs: hrs, status: status, total: price(veh, zone, hrs).total };
            }
            var res = [
                R("BK-2041", "Downtown Hub", "A12", "Car", 1, "09:00", 4, "Upcoming"),
                R("BK-2039", "Harbor Park", "A21", "EV", 3, "18:00", 6, "Upcoming"),
                R("BK-2036", "Airport Plaza", "A07", "SUV", -6, "07:30", 48, "Completed"),
                R("BK-2031", "Downtown Hub", "A05", "Car", -13, "08:00", 9, "Completed"),
                R("BK-2027", "Business Park", "A14", "Bike", -21, "10:00", 24, "Completed"),
                R("BK-2022", "Vault Storage", "A02", "Car", -34, "12:00", 72, "Completed"),
                R("BK-2018", "Riverside Moto", "A09", "Bike", -40, "09:00", 3, "Cancelled")
            ];
            function P(id, off, desc, method, amount, status, ref) {
                return { id: id, date: dayOffset(off), desc: desc, method: method, amount: amount, status: status, ref: ref };
            }
            var pays = [
                P("PY-8834", -42, "Reservation BK-2018 · Riverside Moto", "Visa •• 4242", res[6].total, "Refunded", "BK-2018"),
                P("PY-8835", -36, "Reservation BK-2022 · Vault Storage", "Visa •• 4242", res[5].total, "Paid", "BK-2022"),
                P("PY-8836", -25, "Monthly pass PS-310 renewal", "Visa •• 4242", 149, "Paid", "PS-310"),
                P("PY-8837", -23, "Reservation BK-2027 · Business Park", "Apple Pay", res[4].total, "Paid", "BK-2027"),
                P("PY-8838", -15, "Reservation BK-2031 · Downtown Hub", "Visa •• 4242", res[3].total, "Paid", "BK-2031"),
                P("PY-8839", -8, "Reservation BK-2036 · Airport Plaza", "Mastercard •• 1881", res[2].total, "Paid", "BK-2036"),
                P("PY-8840", -2, "Reservation BK-2039 · Harbor Park", "Visa •• 4242", res[1].total, "Paid", "BK-2039"),
                P("PY-8841", 0, "Reservation BK-2041 · Downtown Hub", "Visa •• 4242", res[0].total, "Paid", "BK-2041")
            ];
            return {
                seq: { bk: 2042, py: 8842, ps: 312 },
                res: res,
                pays: pays,
                passes: [
                    { id: "PS-310", plan: "Premium", vehicle: "Car", zone: "Downtown Hub", slot: "A12", price: 149, status: "Active", renews: dayOffset(5) },
                    { id: "PS-311", plan: "Standard", vehicle: "Bike", zone: "Riverside Moto", slot: "Any bay", price: 89, status: "Active", renews: dayOffset(19) }
                ],
                usage: [2, 5, 3, 7, 4, 6, 3]
            };
        }

        var S = store("spotly-cdata", seed);
        var sel = null;                                   /* selected slot */
        var form = $("#res-form");

        function persist() { save("spotly-cdata", S); }
        function nextId(kind, prefix) { var n = S.seq[kind]++; return prefix + n; }
        function addPay(desc, amount, ref, method) {
            S.pays.push({ id: nextId("py", "PY-"), date: iso(new Date()), desc: desc, method: method || "Visa •• 4242", amount: amount, status: "Paid", ref: ref });
        }

        /* ----- overview ----- */
        function renderOverview() {
            var up = S.res.filter(function (r) { return r.status === "Upcoming"; });
            var act = S.passes.filter(function (p) { return p.status === "Active"; });
            var spent = S.pays.reduce(function (a, p) { return a + (p.status === "Paid" ? p.amount : 0); }, 0);
            var hrs = S.res.reduce(function (a, r) { return a + (r.status === "Completed" ? r.hrs : 0); }, 0);
            countTo($("#k-res"), up.length);
            countTo($("#k-pass"), act.length);
            countTo($("#k-spent"), spent, function (v) { return "$" + Math.round(v).toLocaleString("en-US"); });
            countTo($("#k-hrs"), hrs);

            var labels = [];
            for (var i = 6; i >= 0; i--) {
                var d = new Date(); d.setDate(d.getDate() - i);
                labels.push(d.toLocaleDateString("en-US", { weekday: "short" }));
            }
            drawChart($("#c-usage"), labels, S.usage, "bar", function (v) { return v + " h"; });

            var p = act[0], box = $("#pass-prev");
            box.innerHTML = p
                ? '<div class="pcard"><div class="pc-t"><span>SPOTLY ' + esc(p.plan) + '</span><i class="fa-solid fa-square-parking"></i></div>' +
                  '<div class="pc-n">' + esc(p.id) + '</div><div class="pc-b"><div><span>Vehicle</span>' + esc(p.vehicle) + '</div><div><span>Location</span>' + esc(p.zone) +
                  '</div><div><span>Renews</span>' + esc(fmtDate(p.renews)) + "</div></div></div>"
                : '<div class="empty">No active pass yet.</div>';

            var list = S.res.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 5);
            $("#up-list").innerHTML = list.map(function (r) {
                return '<div class="item"><div class="ia"><i class="fa-solid fa-square-parking"></i></div>' +
                    '<div class="im"><b>' + esc(r.zone) + " · Bay " + esc(r.slot) + "</b><small>" + esc(r.id) + " · " + esc(fmtDate(r.date)) + ", " + esc(r.time) + " · " + r.hrs + " h · " + esc(r.vehicle) + "</small></div>" +
                    '<div class="ir">' + pill(r.status) + '<span class="amt">' + money(r.total) + "</span>" +
                    (r.status === "Upcoming" ? '<button class="btn btn-o btn-sm" data-cancel="' + esc(r.id) + '">Cancel</button>' : "") + "</div></div>";
            }).join("") || '<div class="empty">No reservations yet.</div>';
        }

        /* ----- reserve ----- */
        function takenSet() {
            var zone = form.zone.value, date = form.date.value, set = {};
            for (var i = 1; i <= 40; i++) if (hash(zone + date + "s" + i) % 100 < 36) set["A" + i] = true;
            S.res.forEach(function (r) {
                if (r.status === "Upcoming" && r.zone === zone && r.date === date) set[r.slot] = true;
            });
            return set;
        }

        function renderSlots() {
            var taken = takenSet();
            if (sel && taken[sel]) sel = null;
            var html = "";
            for (var i = 1; i <= 40; i++) {
                var id = "A" + i, t = taken[id];
                html += '<button type="button" class="slot' + (sel === id ? " sel" : "") + '" data-slot="' + id + '"' + (t ? " disabled" : "") +
                    ' aria-pressed="' + (sel === id) + '" aria-label="Bay ' + id + (t ? " taken" : "") + '">' + id + "</button>";
            }
            $("#slot-grid").innerHTML = html;
            renderSum();
        }

        function renderSum() {
            var hrs = Math.max(1, Math.min(720, parseInt(form.hrs.value, 10) || 1));
            var p = price(form.vehicle.value, form.zone.value, hrs);
            $("#sum").className = "sum";
            $("#sum").innerHTML =
                "<div>Bay<b>" + (sel ? esc(sel) : "Not selected") + "</b></div>" +
                "<div>Rate<b>" + money(p.hr) + " / hr</b></div>" +
                "<div>Duration<b>" + hrs + " h</b></div>" +
                "<div>Subtotal<b>" + money(p.sub) + (p.capped ? " · daily cap" : "") + "</b></div>" +
                "<div>Tax (8%)<b>" + money(p.tax) + "</b></div>" +
                '<div class="tot">Total<b>' + money(p.total) + "</b></div>";
        }

        function initForm() {
            var today = iso(new Date());
            form.date.min = today;
            form.date.value = dayOffset(1);
            form.addEventListener("change", renderSlots);
            form.addEventListener("input", function (e) { if (e.target.name === "hrs") renderSum(); });
            $("#slot-grid").addEventListener("click", function (e) {
                var b = e.target.closest("[data-slot]");
                if (!b || b.disabled) return;
                sel = sel === b.getAttribute("data-slot") ? null : b.getAttribute("data-slot");
                renderSlots();
            });
            form.addEventListener("submit", function (e) {
                e.preventDefault();
                var hrs = Math.max(1, Math.min(720, parseInt(form.hrs.value, 10) || 0));
                if (!form.date.value || form.date.value < today) { toast("Please choose today or a future date.", true); return; }
                if (!hrs) { toast("Enter the number of hours.", true); return; }
                if (!sel) { toast("Pick a free bay first.", true); return; }
                var p = price(form.vehicle.value, form.zone.value, hrs);
                var id = nextId("bk", "BK-");
                S.res.push({ id: id, zone: form.zone.value, slot: sel, vehicle: form.vehicle.value, date: form.date.value, time: form.time.value || "09:00", hrs: hrs, status: "Upcoming", total: p.total });
                addPay("Reservation " + id + " · " + form.zone.value, p.total, id);
                persist();
                sel = null;
                renderAll();
                toast("Reservation " + id + " confirmed.");
                go("overview");
            });
        }

        /* ----- passes ----- */
        function renderPasses() {
            $("#passes").innerHTML = S.passes.map(function (p) {
                var live = p.status !== "Cancelled";
                return '<article class="pass"><div class="pass-h"><div><h3>' + esc(p.plan) + " pass</h3><small>" + esc(p.id) + "</small></div>" + pill(p.status) + "</div>" +
                    "<dl><div><dt>Vehicle</dt><dd>" + esc(p.vehicle) + "</dd></div><div><dt>Location</dt><dd>" + esc(p.zone) + "</dd></div>" +
                    "<div><dt>Bay</dt><dd>" + esc(p.slot) + "</dd></div><div><dt>Price / month</dt><dd>" + money(p.price) + "</dd></div>" +
                    "<div><dt>Next renewal</dt><dd>" + (live ? esc(fmtDate(p.renews)) : "—") + "</dd></div></dl>" +
                    (live
                        ? '<div class="acts"><button class="btn btn-p btn-sm" data-pass="renew" data-id="' + esc(p.id) + '"><i class="fa-solid fa-rotate"></i> Renew</button>' +
                          '<button class="btn btn-o btn-sm" data-pass="pause" data-id="' + esc(p.id) + '">' + (p.status === "Paused" ? "Resume" : "Pause") + "</button>" +
                          '<button class="btn btn-d btn-sm" data-pass="cancel" data-id="' + esc(p.id) + '">Cancel</button></div>'
                        : "") + "</article>";
            }).join("") || '<div class="panel empty">No passes yet — buy your first one.</div>';
        }

        function newPassDialog() {
            var opts = Object.keys(PLANS).map(function (k) { return "<option>" + k + "</option>"; }).join("");
            var zones = Object.keys(ZONEX).map(function (k) { return "<option>" + k + "</option>"; }).join("");
            var vehs = Object.keys(RATE).map(function (k) { return "<option>" + k + "</option>"; }).join("");
            modal(
                '<form id="np-form"><h3>Buy a monthly pass</h3><p class="sub">Billed every 30 days. Cancel any time.</p>' +
                '<div class="fld"><label>Plan</label><select class="inp" name="plan">' + opts + "</select></div>" +
                '<div class="row2"><div class="fld"><label>Vehicle</label><select class="inp" name="veh">' + vehs + "</select></div>" +
                '<div class="fld"><label>Location</label><select class="inp" name="zone">' + zones + "</select></div></div>" +
                '<div class="sum"><div class="tot">Today<b id="np-total">' + money(PLANS.Standard) + '</b></div></div>' +
                '<div class="mdl-act"><button type="button" class="btn btn-o btn-sm" data-close>Cancel</button>' +
                '<button class="btn btn-p btn-sm" type="submit"><i class="fa-solid fa-lock"></i> Pay &amp; activate</button></div></form>',
                function (w) {
                    var f = $("#np-form", w);
                    f.plan.addEventListener("change", function () { $("#np-total", w).textContent = money(PLANS[f.plan.value]); });
                    f.addEventListener("submit", function (e) {
                        e.preventDefault();
                        var id = nextId("ps", "PS-"), pr = PLANS[f.plan.value];
                        S.passes.push({ id: id, plan: f.plan.value, vehicle: f.veh.value, zone: f.zone.value, slot: f.plan.value === "Standard" ? "Any bay" : "Reserved", price: pr, status: "Active", renews: dayOffset(30) });
                        addPay("Monthly pass " + id + " · " + f.plan.value, pr, id);
                        persist(); closeModal(); renderAll();
                        toast("Pass " + id + " is now active.");
                    });
                }
            );
        }

        function passAction(act, id) {
            var p = S.passes.filter(function (x) { return x.id === id; })[0];
            if (!p) return;
            if (act === "renew") {
                var d = new Date(p.renews + "T00:00:00"); d.setDate(d.getDate() + 30);
                p.renews = iso(d); p.status = "Active";
                addPay("Monthly pass " + p.id + " renewal", p.price, p.id);
                persist(); renderAll(); toast("Pass " + p.id + " renewed for 30 days.");
            } else if (act === "pause") {
                p.status = p.status === "Paused" ? "Active" : "Paused";
                persist(); renderAll(); toast("Pass " + p.id + (p.status === "Paused" ? " paused." : " resumed."));
            } else if (act === "cancel") {
                confirmBox("Cancel pass " + p.id + "?", "Your pass stays valid until the end of the current period, then stops renewing.", "Cancel pass", function () {
                    p.status = "Cancelled"; persist(); renderAll(); toast("Pass " + p.id + " cancelled.");
                });
            }
        }

        /* ----- payments + receipts ----- */
        function sortedPays() {
            return S.pays.slice().sort(function (a, b) {
                return a.date === b.date ? (a.id < b.id ? 1 : -1) : (a.date < b.date ? 1 : -1);
            });
        }

        function renderPayments() {
            $("#pay-body").innerHTML = sortedPays().map(function (p) {
                return "<tr><td><b>" + esc(p.id) + "</b></td><td>" + esc(fmtDate(p.date)) + "</td><td>" + esc(p.desc) + '</td><td class="mut">' + esc(p.method) +
                    '</td><td class="num">' + money(p.amount) + "</td><td>" + pill(p.status) + "</td><td>" +
                    (p.status === "Paid"
                        ? '<button class="ib" data-dl="' + esc(p.id) + '" aria-label="Download receipt ' + esc(p.id) + '" title="Download receipt"><i class="fa-solid fa-download"></i></button>'
                        : '<span class="mut">—</span>') + "</td></tr>";
            }).join("");
            applyFilter();
        }

        function renderReceipts() {
            var paid = sortedPays().filter(function (p) { return p.status === "Paid"; });
            $("#receipts").innerHTML = paid.map(function (p) {
                return '<div class="item"><div class="ia"><i class="fa-solid fa-receipt"></i></div>' +
                    '<div class="im"><b>' + esc(p.desc) + "</b><small>" + esc(p.id) + " · " + esc(fmtDate(p.date)) + " · " + esc(p.method) + "</small></div>" +
                    '<div class="ir"><span class="amt">' + money(p.amount) + '</span><button class="btn btn-o btn-sm" data-dl="' + esc(p.id) + '"><i class="fa-solid fa-download"></i> Download</button></div></div>';
            }).join("") || '<div class="empty">No paid transactions yet.</div>';
        }

        function receiptHTML(p) {
            var u = session(), who = u ? u.name : "Guest";
            var sub = r2(p.amount / (1 + TAX)), tax = r2(p.amount - sub);
            return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
                "<title>Receipt " + esc(p.id) + " | SPOTLY</title><style>" +
                "body{font-family:Inter,Arial,sans-serif;background:#f3f1ed;color:#1a1a1a;margin:0;padding:32px}" +
                ".r{max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:36px;box-shadow:0 10px 40px rgba(0,0,0,.08)}" +
                ".h{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #f28b35;padding-bottom:18px;margin-bottom:22px}" +
                ".l{font-size:24px;font-weight:800;letter-spacing:.05em}.l b{color:#f28b35}" +
                ".paid{background:#e3f7ee;color:#11805a;font-weight:700;font-size:12px;padding:5px 12px;border-radius:99px}" +
                "table{width:100%;border-collapse:collapse;font-size:14px}td{padding:10px 0;border-bottom:1px solid #eee}td:last-child{text-align:right}" +
                ".t td{font-size:18px;font-weight:700;border:0;padding-top:16px}.m{color:#767676;font-size:13px;margin-top:22px;line-height:1.6}" +
                "button{margin-top:20px;padding:11px 20px;border:0;border-radius:10px;background:#f28b35;color:#fff;font-weight:700;cursor:pointer}" +
                "@media print{body{background:#fff;padding:0}.r{box-shadow:none}button{display:none}}</style></head><body><div class=\"r\">" +
                '<div class="h"><div class="l">SPOT<b>LY</b></div><span class="paid">PAID</span></div>' +
                "<table><tr><td>Receipt no.</td><td><b>" + esc(p.id) + "</b></td></tr><tr><td>Date</td><td>" + esc(fmtDate(p.date)) + "</td></tr>" +
                "<tr><td>Customer</td><td>" + esc(who) + "</td></tr><tr><td>Description</td><td>" + esc(p.desc) + "</td></tr>" +
                "<tr><td>Payment method</td><td>" + esc(p.method) + "</td></tr><tr><td>Subtotal</td><td>" + money(sub) + "</td></tr>" +
                "<tr><td>Tax (8%)</td><td>" + money(tax) + '</td></tr><tr class="t"><td>Total paid</td><td>' + money(p.amount) + "</td></tr></table>" +
                '<p class="m">Thank you for choosing SPOTLY. Questions? hello@spotly.com</p>' +
                '<button onclick="window.print()">Print receipt</button></div></body></html>';
        }

        /* ----- events ----- */
        dash.addEventListener("click", function (e) {
            var dl = e.target.closest("[data-dl]");
            if (dl) {
                var p = S.pays.filter(function (x) { return x.id === dl.getAttribute("data-dl"); })[0];
                if (p) { download("SPOTLY-receipt-" + p.id + ".html", "text/html", receiptHTML(p)); toast("Receipt " + p.id + " downloaded."); }
                return;
            }
            var c = e.target.closest("[data-cancel]");
            if (c) {
                var id = c.getAttribute("data-cancel");
                confirmBox("Cancel reservation " + id + "?", "Your payment will be marked as refunded.", "Cancel reservation", function () {
                    S.res.forEach(function (r) { if (r.id === id) r.status = "Cancelled"; });
                    S.pays.forEach(function (x) { if (x.ref === id) x.status = "Refunded"; });
                    persist(); renderAll(); toast("Reservation " + id + " cancelled.");
                });
                return;
            }
            var pa = e.target.closest("[data-pass]");
            if (pa) passAction(pa.getAttribute("data-pass"), pa.getAttribute("data-id"));
        });
        $("#new-pass").addEventListener("click", newPassDialog);

        function renderAll() { renderOverview(); renderSlots(); renderPasses(); renderPayments(); renderReceipts(); }

        initForm();
        renderAll();
    }

    /* =====================================================
       4. ADMIN DASHBOARD
    ===================================================== */
    function admin() {
        function seed() {
            function B(id, cust, zone, slot, veh, status, amt) { return { id: id, cust: cust, zone: zone, slot: slot, vehicle: veh, status: status, amount: amt }; }
            return {
                bookings: [
                    B("BK-2052", "Maya Ortiz", "Airport Plaza", "A18", "SUV", "Pending", 96.5),
                    B("BK-2051", "Daniel Wright", "Downtown Hub", "A03", "Car", "Pending", 17.28),
                    B("BK-2050", "Priya Nair", "Vault Storage", "A11", "Car", "Confirmed", 232.4),
                    B("BK-2049", "Lucas Meyer", "Harbor Park", "A07", "EV", "Active", 29.7),
                    B("BK-2048", "Sofia Rossi", "Business Park", "A22", "Car", "Confirmed", 38.9),
                    B("BK-2047", "Omar Haddad", "Riverside Moto", "A05", "Bike", "Active", 8.4),
                    B("BK-2046", "Chloe Bennett", "Downtown Hub", "A15", "Truck", "Completed", 64.8),
                    B("BK-2045", "Ethan Park", "Airport Plaza", "A30", "Car", "Completed", 51.84),
                    B("BK-2044", "Amara Okafor", "Harbor Park", "A02", "SUV", "Cancelled", 27.0),
                    B("BK-2043", "Noah Fischer", "Business Park", "A09", "Car", "Completed", 43.2),
                    B("BK-2042", "Isabella Cruz", "Vault Storage", "A04", "SUV", "Pending", 188.0),
                    B("BK-2041", "Liam Carter", "Downtown Hub", "A12", "Car", "Confirmed", 17.28),
                    B("BK-2040", "Hana Sato", "Riverside Moto", "A17", "Bike", "Completed", 12.6),
                    B("BK-2039", "Victor Alves", "Harbor Park", "A21", "EV", "Confirmed", 35.64)
                ],
                customers: [
                    ["Maya Ortiz", "maya.ortiz@example.com", "Premium", 1840, "Active"],
                    ["Daniel Wright", "daniel.wright@example.com", "Standard", 920, "Active"],
                    ["Priya Nair", "priya.nair@example.com", "Vault", 3260, "Active"],
                    ["Lucas Meyer", "lucas.meyer@example.com", "Pay as you go", 214, "Active"],
                    ["Sofia Rossi", "sofia.rossi@example.com", "Premium", 1475, "Active"],
                    ["Omar Haddad", "omar.haddad@example.com", "Standard", 612, "Active"],
                    ["Chloe Bennett", "chloe.bennett@example.com", "Pay as you go", 388, "Inactive"],
                    ["Ethan Park", "ethan.park@example.com", "Premium", 2105, "Active"],
                    ["Amara Okafor", "amara.okafor@example.com", "Standard", 540, "Inactive"],
                    ["Noah Fischer", "noah.fischer@example.com", "Vault", 2890, "Active"]
                ]
            };
        }

        var S = store("spotly-adata", seed);
        var ZONES = [
            { n: "Downtown Hub", cap: 320, occ: 248, rev: 11840 },
            { n: "Airport Plaza", cap: 400, occ: 296, rev: 16420 },
            { n: "Harbor Park", cap: 220, occ: 150, rev: 6310 },
            { n: "Business Park", cap: 260, occ: 190, rev: 8560 },
            { n: "Vault Storage", cap: 180, occ: 132, rev: 8940 },
            { n: "Riverside Moto", cap: 116, occ: 58, rev: 2210 }
        ];
        var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
        var REVENUE = [31.2, 33.8, 36.5, 38.1, 41.7, 44.9, 47.3, 49.8, 51.6, 50.2, 54.3];

        function persist() { save("spotly-adata", S); }

        function zoneBar(z) {
            var pct = Math.round(z.occ / z.cap * 100);
            return '<div class="bar-t' + (pct >= 85 ? " hi" : "") + '"><i data-w="' + pct + '"></i></div>';
        }

        function renderOverview() {
            drawChart($("#c-rev"), MONTHS, REVENUE, "line", function (v) { return "$" + v + "k"; });

            var occ = ZONES.reduce(function (a, z) { return a + z.occ; }, 0);
            var cap = ZONES.reduce(function (a, z) { return a + z.cap; }, 0);
            var pct = occ / cap;
            var arc = $("#donut-arc");
            var label = arc && arc.closest(".panel") ? $("p b", arc.closest(".panel")) : null;
            if (label) label.textContent = Math.round(pct * 100) + "%";
            if (arc) requestAnimationFrame(function () { arc.style.strokeDasharray = (2 * Math.PI * 60 * pct).toFixed(1) + " 400"; });

            var zones = $("#zones");
            zones.innerHTML = ZONES.map(function (z) {
                return '<div class="pr"><div class="pr-h">' + esc(z.n) + "<span>" + Math.round(z.occ / z.cap * 100) + "%</span></div>" + zoneBar(z) + "</div>";
            }).join("");
            growBars(zones);

            $("#recent").innerHTML = S.bookings.slice(0, 5).map(function (b) {
                return '<div class="item"><div class="ia">' + esc(b.cust.charAt(0)) + "</div>" +
                    '<div class="im"><b>' + esc(b.id) + " · " + esc(b.cust) + "</b><small>" + esc(b.zone) + " · Bay " + esc(b.slot) + " · " + esc(b.vehicle) + "</small></div>" +
                    '<div class="ir">' + pill(b.status) + '<span class="amt">' + money(b.amount) + "</span></div></div>";
            }).join("");
        }

        function renderBookings() {
            $("#bk-body").innerHTML = S.bookings.map(function (b) {
                var act = b.status === "Pending"
                    ? '<div class="acts"><button class="ib ok" data-bk="Confirmed" data-id="' + esc(b.id) + '" aria-label="Approve ' + esc(b.id) + '" title="Approve"><i class="fa-solid fa-check"></i></button>' +
                      '<button class="ib no" data-bk="Rejected" data-id="' + esc(b.id) + '" aria-label="Reject ' + esc(b.id) + '" title="Reject"><i class="fa-solid fa-xmark"></i></button></div>'
                    : (b.status === "Confirmed" || b.status === "Active")
                        ? '<button class="ib no" data-bk="Cancelled" data-id="' + esc(b.id) + '" aria-label="Cancel ' + esc(b.id) + '" title="Cancel booking"><i class="fa-solid fa-ban"></i></button>'
                        : '<span class="mut">—</span>';
                return "<tr><td><b>" + esc(b.id) + "</b></td><td>" + esc(b.cust) + "</td><td>" + esc(b.zone) + "</td><td>" + esc(b.slot) + '</td><td class="mut">' + esc(b.vehicle) +
                    "</td><td>" + pill(b.status) + '</td><td class="num">' + money(b.amount) + "</td><td>" + act + "</td></tr>";
            }).join("");
            applyFilter();
        }

        function renderZones() {
            var box = $("#z-full");
            box.innerHTML = ZONES.map(function (z) {
                return '<article class="panel zone"><h3>' + esc(z.n) + '</h3><p class="sub">' + z.cap + " bays in total</p>" + zoneBar(z) +
                    '<div class="zm"><span>Occupied <b>' + z.occ + "</b></span><span>Free <b>" + (z.cap - z.occ) + "</b></span><span><b>" + Math.round(z.occ / z.cap * 100) + "%</b></span></div>" +
                    '<div class="zr">Revenue this month<b>' + money(z.rev) + "</b></div></article>";
            }).join("");
            growBars(box);
        }

        function renderCustomers() {
            $("#cu-body").innerHTML = S.customers.map(function (c) {
                return "<tr><td><b>" + esc(c[0]) + '</b></td><td class="mut">' + esc(c[1]) + "</td><td>" + esc(c[2]) + '</td><td class="num">' + money(c[3]) + "</td><td>" + pill(c[4]) + "</td></tr>";
            }).join("");
        }

        function csv() {
            function cell(v) {
                v = String(v);
                if (/^[=+\-@]/.test(v)) v = "'" + v;
                return '"' + v.replace(/"/g, '""') + '"';
            }
            var rows = [["ID", "Customer", "Location", "Slot", "Vehicle", "Status", "Amount (USD)"]];
            S.bookings.forEach(function (b) { rows.push([b.id, b.cust, b.zone, b.slot, b.vehicle, b.status, b.amount.toFixed(2)]); });
            return rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
        }

        dash.addEventListener("click", function (e) {
            var b = e.target.closest("[data-bk]");
            if (b) {
                var id = b.getAttribute("data-id"), to = b.getAttribute("data-bk");
                var apply = function () {
                    S.bookings.forEach(function (x) { if (x.id === id) x.status = to; });
                    persist(); renderBookings(); renderOverview();
                    toast("Booking " + id + " " + to.toLowerCase() + ".");
                };
                if (to === "Cancelled" || to === "Rejected") confirmBox((to === "Rejected" ? "Reject " : "Cancel ") + id + "?", "The customer will be notified.", to === "Rejected" ? "Reject" : "Cancel booking", apply);
                else apply();
                return;
            }
            if (e.target.closest("#export")) {
                download("spotly-bookings-" + iso(new Date()) + ".csv", "text/csv;charset=utf-8", "﻿" + csv());
                toast("Bookings exported as CSV.");
            }
        });

        renderOverview(); renderBookings(); renderZones(); renderCustomers();
    }

    /* ---------- boot ---------- */
    /* script.js injects the public site header into every page; dashboards
       have their own sidebar + top bar, so drop it here. */
    var siteHeader = document.getElementById("sp-header");
    if (siteHeader) siteHeader.remove();
    document.body.style.paddingTop = "0";

    paintUser();
    show(location.hash.slice(1) || "overview");
    if (ROLE === "admin") admin(); else customer();
})();

})();

/* === admin.js === */
(function () {
/**
 * SPOTLY - Admin Dashboard Logic
 * Gate Barrier Control, ANPR Live Stream Simulator, Maintenance Slot Toggle
 */

document.addEventListener('DOMContentLoaded', () => {
  initGateControls();
  initANPRSimulator();
  initAdminSlotManagement();
});

/* ==========================================================================
   Gate Barrier Interactive Module
   ========================================================================== */
function initGateControls() {
  const gate1Btn = document.getElementById('toggleGate1');
  const gate2Btn = document.getElementById('toggleGate2');
  const arm1 = document.getElementById('gateArm1');
  const arm2 = document.getElementById('gateArm2');
  const status1 = document.getElementById('gateStatus1');
  const status2 = document.getElementById('gateStatus2');

  if (gate1Btn && arm1) {
    let isOpen1 = false;
    gate1Btn.addEventListener('click', () => {
      isOpen1 = !isOpen1;
      arm1.classList.toggle('open', isOpen1);
      if (isOpen1) {
        gate1Btn.innerText = 'Close Barrier';
        status1.innerText = 'OPEN';
        status1.className = 'badge badge-emerald';
        if (typeof showToast === 'function') showToast('Gate 1 opened (Entry Lane 1)', '🚧');
      } else {
        gate1Btn.innerText = 'Open Barrier';
        status1.innerText = 'LOCKED';
        status1.className = 'badge badge-ruby';
        if (typeof showToast === 'function') showToast('Gate 1 closed & locked', '🔒');
      }
    });
  }

  if (gate2Btn && arm2) {
    let isOpen2 = false;
    gate2Btn.addEventListener('click', () => {
      isOpen2 = !isOpen2;
      arm2.classList.toggle('open', isOpen2);
      if (isOpen2) {
        gate2Btn.innerText = 'Close Barrier';
        status2.innerText = 'OPEN';
        status2.className = 'badge badge-emerald';
        if (typeof showToast === 'function') showToast('Gate 2 opened (VIP Entry Lane)', '🚧');
      } else {
        gate2Btn.innerText = 'Open Barrier';
        status2.innerText = 'LOCKED';
        status2.className = 'badge badge-ruby';
        if (typeof showToast === 'function') showToast('Gate 2 closed & locked', '🔒');
      }
    });
  }
}

/* ==========================================================================
   ANPR License Plate Live Feed Simulation
   ========================================================================== */
function initANPRSimulator() {
  const logTable = document.getElementById('anprLogBody');
  if (!logTable) return;

  const mockPlates = [
    { plate: 'CA-982-FXA', make: 'Porsche 911 GT3', gate: 'Gate 2 (VIP)', status: 'Authorized - Pass #8920' },
    { plate: 'NY-418-LOM', make: 'Tesla Model S Plaid', gate: 'Gate 1 (Main)', status: 'Reserved - Bay EV-02' },
    { plate: 'TX-773-WQR', make: 'Mercedes-Benz G63', gate: 'Gate 2 (VIP)', status: 'Authorized - Pass #4410' },
    { plate: 'IL-552-ZOP', make: 'BMW M4 Competition', gate: 'Gate 1 (Main)', status: 'Checked In - Bay B-07' },
    { plate: 'FL-329-TRV', make: 'Audi RS6 Avant', gate: 'Gate 1 (Main)', status: 'Hourly Ticket Issued' }
  ];

  let index = 0;

  // Add random incoming vehicle every 7 seconds
  setInterval(() => {
    const item = mockPlates[index % mockPlates.length];
    index++;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${item.plate}</strong></td>
      <td>${item.make}</td>
      <td>${item.gate}</td>
      <td><span class="badge badge-emerald">${item.status}</span></td>
      <td>${timeStr}</td>
    `;

    logTable.prepend(row);

    // Keep table to at most 6 rows
    if (logTable.children.length > 6) {
      logTable.removeChild(logTable.lastChild);
    }
  }, 7500);
}

/* ==========================================================================
   Admin Slot Maintenance Management
   ========================================================================== */
function initAdminSlotManagement() {
  const blockBtns = document.querySelectorAll('.btn-admin-slot-toggle');
  blockBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const slotRow = btn.closest('tr');
      const badge = slotRow.querySelector('.slot-status-badge');
      
      if (btn.innerText.includes('Block')) {
        btn.innerText = 'Unblock';
        badge.innerText = 'MAINTENANCE';
        badge.className = 'badge badge-ruby slot-status-badge';
        if (typeof showToast === 'function') showToast(`Bay marked for maintenance.`, '🛠️');
      } else {
        btn.innerText = 'Block';
        badge.innerText = 'AVAILABLE';
        badge.className = 'badge badge-emerald slot-status-badge';
        if (typeof showToast === 'function') showToast(`Bay restored to available pool.`, '✅');
      }
    });
  });
}

})();

/* === script.js === */
(function () {
// ===========================================RTL============================================//
/* =========================================
   SPOTLY - MAIN JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // -------------------------------------
    // 1. CURRENT YEAR
    // -------------------------------------

    const yearElement = document.getElementById("current-year");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }


    // -------------------------------------
    // 2. SMOOTH SCROLLING
    // -------------------------------------

    document.querySelectorAll('a[href^="#"]').forEach(link => {

        link.addEventListener("click", event => {

            const targetId = link.getAttribute("href");

            if (!targetId || targetId === "#") return;

            const target = document.querySelector(targetId);

            if (!target) return;

            event.preventDefault();

            const headerHeight = 90;

            const targetPosition =
                target.getBoundingClientRect().top +
                window.scrollY -
                headerHeight;

            window.scrollTo({
                top: targetPosition,
                behavior: "smooth"
            });

        });

    });


    // -------------------------------------
    // 3. SCROLL ANIMATIONS (below the hero)
    // -------------------------------------

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const gsapAvailable =
        typeof gsap !== "undefined" &&
        typeof ScrollTrigger !== "undefined";

    function showAllAnimatedElements() {
        document.querySelectorAll(
            ".reveal-up, .reveal-left, .reveal-right"
        ).forEach(element => {
            element.style.opacity = "1";
            element.style.transform = "none";
        });

        document.querySelectorAll(".pv-counter").forEach(counter => {
            counter.textContent = counter.dataset.target || "0";
        });
    }

    if (!gsapAvailable || prefersReducedMotion) {

        showAllAnimatedElements();

    } else {

        gsap.registerPlugin(ScrollTrigger);


        // ---------------------------------
        // GENERIC SCROLL REVEALS
        // ---------------------------------

        gsap.utils.toArray(".reveal-up").forEach(element => {

            gsap.fromTo(
                element,
                {
                    y: 55,
                    opacity: 0
                },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.9,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: element,
                        start: "top 88%",
                        once: true
                    }
                }
            );

        });


        // ---------------------------------
        // ABOUT IMAGE REVEAL
        // ---------------------------------

        gsap.fromTo(
            ".reveal-left",
            {
                x: -65,
                opacity: 0
            },
            {
                x: 0,
                opacity: 1,
                duration: 1,
                ease: "power3.out",
                scrollTrigger: {
                    trigger: ".pv-about-grid",
                    start: "top 78%",
                    once: true
                }
            }
        );


        // ---------------------------------
        // ABOUT CONTENT REVEAL
        // ---------------------------------

        gsap.fromTo(
            ".reveal-right",
            {
                x: 65,
                opacity: 0
            },
            {
                x: 0,
                opacity: 1,
                duration: 1,
                ease: "power3.out",
                scrollTrigger: {
                    trigger: ".pv-about-grid",
                    start: "top 78%",
                    once: true
                }
            }
        );


        // ---------------------------------
        // SERVICE CARD STAGGER
        // ---------------------------------

        gsap.fromTo(
            ".pv-service-card",
            {
                y: 65,
                opacity: 0
            },
            {
                y: 0,
                opacity: 1,
                duration: 0.8,
                stagger: 0.16,
                ease: "power3.out",
                scrollTrigger: {
                    trigger: ".pv-services-grid",
                    start: "top 82%",
                    once: true
                }
            }
        );


        // ---------------------------------
        // STATISTICS COUNTER ANIMATION
        // ---------------------------------

        const counters = document.querySelectorAll(".pv-counter");

        counters.forEach(counter => {

            const targetValue = Number(counter.dataset.target);

            if (!Number.isFinite(targetValue)) return;

            const counterObject = { value: 0 };

            gsap.to(counterObject, {
                value: targetValue,
                duration: 1.8,
                ease: "power2.out",

                onUpdate: () => {
                    counter.textContent = Math.round(
                        counterObject.value
                    );
                },

                scrollTrigger: {
                    trigger: ".pv-stats",
                    start: "top 85%",
                    once: true
                }
            });

        });

    }


    // -------------------------------------
    // 4. INITIALIZATION
    // -------------------------------------

});

// ================HEADER.JS===========================//

/* =========================================
   SPOTLY - HEADER COMPONENT
   Builds the header markup (shared by every page), dropdowns,
   mobile drawer, scroll state. Theme + RTL live in theme.js / rtl.js.
========================================= */
(function () {

    /* ---------- Lucide-style 24px stroke icons ---------- */
    var ICONS = {
        parking:  '<rect width="18" height="18" x="3" y="3" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
        chevron:  '<path d="m6 9 6 6 6-6"/>',
        house:    '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        gem:      '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
        user:     '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        shield:   '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        login:    '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
        arrow:    '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
        moon:     '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
        /* plain globe (no label, no dropdown) - LTR / RTL switch */
        rtl:      '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'
    };

    function icon(name, cls) {
        return '<svg class="sp-i ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
               'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
    }

    /* ---------- navigation model ---------- */
    var NAV = [
        { label: "Home", children: [
            { label: "Home Classic", desc: "Warm, timeless & welcoming", href: "index.html", icon: "house" },
            { label: "Home Luxury",  desc: "Premium, cinematic experience", href: "home-2.html", icon: "gem" }
        ]},
        { label: "About Us",      href: "about.html" },
        { label: "Parking Plans", href: "parking%20plans.html" },
        { label: "Pricing",       href: "pricing.html" },
        { label: "Locations",     href: "location.html" },
        { label: "Contact Us",    href: "contact.html" },
        { label: "Dashboard", end: true, children: [
            { label: "Customer Dashboard",  desc: "Bookings, passes & receipts", href: "user-dashboard.html", icon: "user" },
            { label: "Admin Dashboard", desc: "Slots, users & revenue",      href: "admin-dashboard.html",    icon: "shield" }
        ]}
    ];

    var current = (location.pathname.split("/").pop() || "index.html").toLowerCase();

    function build() {
        var items = NAV.map(function (n) {
            if (!n.children) {
                return '<div class="sp-item"><a class="sp-link' + (current === n.href.toLowerCase() ? " is-active" : "") +
                       '" href="' + n.href + '">' + n.label + '</a></div>';
            }
            var active = n.children.some(function (c) { return c.href.toLowerCase() === current; });
            var subs = n.children.map(function (c) {
                return '<a class="sp-sub' + (c.href.toLowerCase() === current ? " is-active" : "") + '" href="' + c.href + '">' +
                       '' +
                       '<span class="sp-sub-txt"><strong>' + c.label + '</strong><small>' + c.desc + '</small></span></a>';
            }).join("");
            return '<div class="sp-item' + (n.end ? " end" : "") + '">' +
                   '<button type="button" class="sp-link' + (active ? " is-active" : "") + '" aria-haspopup="true" aria-expanded="false">' +
                   n.label + icon("chevron", "sp-caret") + '</button>' +
                   '<div class="sp-panel"><div class="sp-panel-inner">' + subs + '</div></div></div>';
        }).join("");

        var loginBtn = '<a class="sp-login" href="login.html"><span class="sp-login-ico">' + icon("login") + '</span>' +
                       '<span>Login</span>' + icon("arrow", "sp-login-arrow") + '</a>';

        return '' +
        '<div class="sp-bar">' +
            '<a class="sp-logo" href="index.html" aria-label="SPOTLY home">' +
                '<span class="sp-logo-mark">' + icon("parking") + '</span>' +
                '<span class="sp-logo-text">SPOT<span>LY</span></span>' +
            '</a>' +
            '<div class="sp-right">' +
                '<nav class="sp-nav" id="sp-nav" aria-label="Primary">' + items +
                    '<div class="sp-drawer-login">' + loginBtn + '</div>' +
                '</nav>' +
                '<div class="sp-actions">' +
                    '<button type="button" class="sp-icon-btn" data-rtl-toggle aria-pressed="false" aria-label="Toggle right-to-left layout" title="Change direction">' + icon("rtl", "sp-rtl-ico") + '</button>' +
                    '<button type="button" class="sp-icon-btn sp-theme-btn" data-theme-toggle aria-label="Toggle dark / light mode" title="Dark / Light">' + icon("sun", "sp-sun") + icon("moon", "sp-moon") + '</button>' +
                    loginBtn +
                '</div>' +
                '<button type="button" class="sp-burger" id="sp-burger" aria-label="Open menu" aria-expanded="false" aria-controls="sp-nav"><span></span><span></span><span></span></button>' +
            '</div>' +
        '</div>' +
        '<div class="sp-overlay" id="sp-overlay"></div>';
    }

    function init() {
        /* login & sign up pages have no header / footer */
        if (document.body && (document.body.dataset.page === "auth" || document.body.dataset.page === "dashboard")) return;
        var hd = document.getElementById("sp-header");
        if (!hd) {
            hd = document.createElement("header");
            hd.id = "sp-header";
            document.body.insertBefore(hd, document.body.firstChild);
        }
        hd.className = "sp-hd";
        hd.innerHTML = build();
        if (window.SpotlyRTL) window.SpotlyRTL.sync();

        var nav = hd.querySelector("#sp-nav");
        var burger = hd.querySelector("#sp-burger");
        var overlay = hd.querySelector("#sp-overlay");
        var items = [].slice.call(hd.querySelectorAll(".sp-item"));
        var canHover = window.matchMedia("(hover: hover) and (min-width: 1025px)");
        var timers = new WeakMap();

        function closeAll(except) {
            items.forEach(function (it) {
                if (it !== except && it.classList.contains("open")) {
                    it.classList.remove("open");
                    var b = it.querySelector("button.sp-link");
                    if (b) b.setAttribute("aria-expanded", "false");
                }
            });
        }

        function setOpen(it, state) {
            var b = it.querySelector("button.sp-link");
            if (!b) return;
            if (state) closeAll(it);
            it.classList.toggle("open", state);
            b.setAttribute("aria-expanded", String(state));
        }

        items.forEach(function (it) {
            var b = it.querySelector("button.sp-link");
            if (!b) return;
            b.addEventListener("click", function () { setOpen(it, !it.classList.contains("open")); });
            it.addEventListener("mouseenter", function () {
                if (!canHover.matches) return;
                clearTimeout(timers.get(it)); setOpen(it, true);
            });
            it.addEventListener("mouseleave", function () {
                if (!canHover.matches) return;
                timers.set(it, setTimeout(function () { setOpen(it, false); }, 140));
            });
        });

        function setMenu(state) {
            nav.classList.toggle("open", state);
            burger.classList.toggle("is-open", state);
            overlay.classList.toggle("show", state);
            burger.setAttribute("aria-expanded", String(state));
            burger.setAttribute("aria-label", state ? "Close menu" : "Open menu");
            document.body.style.overflow = state ? "hidden" : "";
            if (!state) closeAll();
        }

        burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
        overlay.addEventListener("click", function () { setMenu(false); });

        document.addEventListener("click", function (e) {
            if (!hd.contains(e.target)) closeAll();
        });

        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            closeAll();
            if (nav.classList.contains("open")) { setMenu(false); burger.focus(); }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 1024 && nav.classList.contains("open")) setMenu(false);
        });

        var darkHero = document.querySelector(".hx");   /* home hero is dark in both themes */
        function onScroll() {
            hd.classList.toggle("is-scrolled", window.scrollY > 16);
            hd.classList.toggle("sp-on-dark", !!darkHero && darkHero.getBoundingClientRect().bottom > 84);
        }
        window.addEventListener("resize", onScroll);
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();




// ========================HERO CLASSIC===========================//
/* =========================================
   SPOTLY - HOME CLASSIC HERO
   Pointer parallax (smoothed). Everything else is pure CSS.
========================================= */
(function () {
    var hero = document.querySelector(".hc");
    if (!hero) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduce || !fine) return;

    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, visible = true;

    hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!raf) raf = requestAnimationFrame(tick);
    });

    hero.addEventListener("pointerleave", function () {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(tick);
    });

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);
    }

    function tick() {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        if (visible) {
            hero.style.setProperty("--mx", cx.toFixed(3));
            hero.style.setProperty("--my", cy.toFixed(3));
        }
        raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(tick) : null;
    }
})();


// ===========================HERO LUXURY=============================//
/* =========================================
   SPOTLY - HOME LUXURY HERO
   1) pointer parallax (CSS vars --mx/--my)  2) gold-dust canvas
========================================= */
(function () {
    var hero = document.querySelector(".hl");
    if (!hero) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var visible = true;

    if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);
    }

    /* ---------- parallax ---------- */
    if (!reduce && fine) {
        var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
        var step = function () {
            cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
            hero.style.setProperty("--mx", cx.toFixed(3));
            hero.style.setProperty("--my", cy.toFixed(3));
            raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(step) : null;
        };
        hero.addEventListener("pointermove", function (e) {
            var r = hero.getBoundingClientRect();
            tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
            ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
            if (!raf) raf = requestAnimationFrame(step);
        });
        hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
    }

    /* ---------- gold dust ---------- */
    var canvas = hero.querySelector(".hl-dust");
    if (!canvas || reduce) return;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [];

    function color() {
        return document.documentElement.getAttribute("data-theme") === "light" ? "168,128,47" : "243,220,162";
    }

    function make(init) {
        return {
            x: Math.random() * W,
            y: init ? Math.random() * H : H + 10,
            r: Math.random() * 1.6 + 0.4,
            vy: Math.random() * 0.35 + 0.12,
            vx: (Math.random() - 0.5) * 0.18,
            a: Math.random() * 0.6 + 0.2,
            p: Math.random() * Math.PI * 2
        };
    }

    function resize() {
        var r = hero.getBoundingClientRect();
        W = r.width; H = r.height;
        canvas.width = W * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = W < 768 ? 28 : 70;
        parts = [];
        for (var i = 0; i < n; i++) parts.push(make(true));
    }

    function draw(t) {
        if (visible && !document.hidden) {
            ctx.clearRect(0, 0, W, H);
            var c = color();
            for (var i = 0; i < parts.length; i++) {
                var p = parts[i];
                p.y -= p.vy; p.x += p.vx + Math.sin(t / 1800 + p.p) * 0.12;
                if (p.y < -10) parts[i] = p = make(false);
                var tw = 0.55 + 0.45 * Math.sin(t / 700 + p.p);
                ctx.beginPath();
                ctx.fillStyle = "rgba(" + c + "," + (p.a * tw).toFixed(3) + ")";
                ctx.arc(p.x, p.y, p.r, 0, 6.283);
                ctx.fill();
            }
        }
        requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    requestAnimationFrame(draw);
})();




// ========================CONTACT PAGE===========================//
/* =========================================
   SPOTLY - CONTACT PAGE
   scroll reveal, card spotlight, FAQ accordion, form validation
========================================= */
(function () {
    if (!document.body.classList.contains("cn-page")) return;

    /* ---------- scroll reveal ---------- */
    var items = [].slice.call(document.querySelectorAll(".cn-reveal"));
    if ("IntersectionObserver" in window) {
        document.body.classList.add("cn-ready");
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
        items.forEach(function (el) { io.observe(el); });
    }

    /* ---------- card spotlight follows the pointer ---------- */
    document.querySelectorAll(".cn-card").forEach(function (card) {
        card.addEventListener("pointermove", function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty("--x", (e.clientX - r.left) + "px");
            card.style.setProperty("--y", (e.clientY - r.top) + "px");
        });
    });

    /* ---------- FAQ accordion (one open at a time) ---------- */
    var qas = [].slice.call(document.querySelectorAll(".cn-qa"));
    qas.forEach(function (qa) {
        var btn = qa.querySelector(".cn-q");
        btn.addEventListener("click", function () {
            var open = !qa.classList.contains("open");
            qas.forEach(function (o) {
                o.classList.remove("open");
                o.querySelector(".cn-q").setAttribute("aria-expanded", "false");
            });
            if (open) { qa.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
        });
    });

    /* ---------- form ---------- */
    var form = document.getElementById("cn-form");
    if (!form) return;
    var wrap = form.closest(".cn-form-wrap");
    var submit = form.querySelector(".cn-submit");

    function errEl(id) { return form.querySelector('.cn-err[data-for="' + id + '"]'); }

    function check(el) {
        var v = (el.value || "").trim(), msg = "";
        if (el.id === "cn-name") {
            if (v.length < 2) msg = "Please enter your name.";
        } else if (el.id === "cn-email") {
            if (!v) msg = "Please enter your email address.";
            else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Please enter a valid email address.";
        } else if (el.id === "cn-phone") {
            if (v && !/^[+()\d\s-]{7,20}$/.test(v)) msg = "Please enter a valid phone number.";
        } else if (el.id === "cn-msg") {
            if (v.length < 10) msg = "Please tell us a little more (at least 10 characters).";
        } else if (el.id === "cn-consent") {
            if (!el.checked) msg = "Please agree so we can reply to you.";
        }
        var box = el.closest(".cn-field"), out = errEl(el.id);
        if (out) out.textContent = msg;
        if (box) box.classList.toggle("bad", !!msg);
        else if (out) out.classList.toggle("show", !!msg);
        return !msg;
    }

    var fields = [].slice.call(form.querySelectorAll("#cn-name, #cn-email, #cn-phone, #cn-msg, #cn-consent"));
    fields.forEach(function (el) {
        el.addEventListener("blur", function () { check(el); });
        el.addEventListener("input", function () {
            var box = el.closest(".cn-field");
            if ((box && box.classList.contains("bad")) || (!box && errEl(el.id).classList.contains("show"))) check(el);
        });
        el.addEventListener("change", function () { if (el.type === "checkbox") check(el); });
    });

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = true, first = null;
        fields.forEach(function (el) {
            if (!check(el)) { ok = false; if (!first) first = el; }
        });
        if (!ok) { first.focus(); return; }

        submit.classList.add("loading");

        /* ---- HOOK YOUR BACKEND HERE (Formspree / PHP / WordPress REST etc.) ----
           var data = new FormData(form);
           fetch("YOUR_ENDPOINT", { method: "POST", body: data }).then(...)
           The timeout below only simulates the request. */
        setTimeout(function () {
            submit.classList.remove("loading");
            wrap.classList.add("sent");
            wrap.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 1200);
    });

    var again = document.getElementById("cn-again");
    if (again) again.addEventListener("click", function () {
        form.reset();
        form.querySelectorAll(".bad").forEach(function (b) { b.classList.remove("bad"); });
        form.querySelectorAll(".cn-err.show").forEach(function (b) { b.classList.remove("show"); });
        wrap.classList.remove("sent");
    });
})();

// =====================PRICING-PREMIUM JS===================
/* SPOTLY - Premium pricing page behaviour */
(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var YEARLY_FACTOR = 0.8; // 20% off on yearly billing

    var VEHICLE_NAMES = {
        scooter: "Scooter & E-Bike",
        motorcycle: "Motorcycle",
        car: "Car",
        suv: "SUV",
        van: "Van",
        truck: "Truck",
        ev: "EV",
        classic: "Classic",
        caravan: "Caravan"
    };

    var state = { vehicle: "car", yearly: false };

    /* ---------- footer year ---------- */
    var y = document.getElementById("current-year");
    if (y) y.textContent = new Date().getFullYear();

    /* ---------- vehicle multipliers from the cards ---------- */
    function multFor(key) {
        var card = document.querySelector('.pp-veh[data-vehicle="' + key + '"]');
        return card ? parseFloat(card.getAttribute("data-mult")) : 1;
    }

    /* ---------- animated number ---------- */
    function animateNumber(el, target) {
        if (!el) return; // element not on this page (shared script)
        var from = parseFloat(el.getAttribute("data-value") || el.textContent) || 0;
        el.setAttribute("data-value", target);
        if (reduceMotion || from === target) { el.textContent = target; return; }
        var start = null;
        var dur = 520;
        function step(ts) {
            if (!start) start = ts;
            var p = Math.min((ts - start) / dur, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(from + (target - from) * eased);
            if (p < 1) requestAnimationFrame(step);
            else {
                el.textContent = target;
                el.classList.remove("pp-bump");
                void el.offsetWidth;
                el.classList.add("pp-bump");
            }
        }
        requestAnimationFrame(step);
    }

    function priceFor(base, mult) {
        return Math.round(base * mult * (state.yearly ? YEARLY_FACTOR : 1));
    }

    /* ---------- update everything ---------- */
    function render() {
        var mult = multFor(state.vehicle);
        var name = VEHICLE_NAMES[state.vehicle] || "Vehicle";

        // plan prices
        document.querySelectorAll(".pp-amount[data-base]").forEach(function (el) {
            animateNumber(el, priceFor(parseFloat(el.getAttribute("data-base")), mult));
        });

        // billed text
        document.querySelectorAll(".pp-billed-text").forEach(function (el) {
            el.textContent = state.yearly ? "yearly" : "monthly";
        });

        // vehicle card "from" prices (Starter base)
        document.querySelectorAll(".pp-veh").forEach(function (card) {
            var m = parseFloat(card.getAttribute("data-mult"));
            var el = card.querySelector("[data-from]");
            if (el) animateNumber(el, priceFor(39, m));
        });

        // banner estimate
        var plusBase = 79;
        var plusPrice = priceFor(plusBase, mult);
        animateNumber(document.getElementById("pp-est-amount"), plusPrice);
        var tag = document.getElementById("pp-est-vehicle");
        if (tag) tag.textContent = name;
        var note = document.getElementById("pp-est-note");
        if (note) {
            note.textContent = state.yearly
                ? "Billed yearly at $" + (plusPrice * 12).toLocaleString("en-US") + " a year (20% off)."
                : "Standard size. Billed monthly, cancel anytime.";
        }

        // plan section label
        var pv = document.getElementById("pp-plan-vehicle");
        if (pv) pv.textContent = name;

        // pills + cards selection
        document.querySelectorAll(".pp-pill").forEach(function (p) {
            var on = p.getAttribute("data-vehicle") === state.vehicle;
            p.classList.toggle("active", on);
            p.setAttribute("aria-pressed", on ? "true" : "false");
        });
        document.querySelectorAll(".pp-veh").forEach(function (c) {
            c.classList.toggle("selected", c.getAttribute("data-vehicle") === state.vehicle);
            c.setAttribute("aria-pressed", c.getAttribute("data-vehicle") === state.vehicle ? "true" : "false");
        });
    }

    function setVehicle(key) {
        if (!VEHICLE_NAMES[key]) return;
        state.vehicle = key;
        render();
    }

    /* ---------- billing toggle ---------- */
    var toggle = document.querySelector(".pp-toggle");
    document.querySelectorAll(".pp-tg").forEach(function (btn) {
        btn.addEventListener("click", function () {
            state.yearly = btn.getAttribute("data-billing") === "yearly";
            toggle.classList.toggle("yearly", state.yearly);
            document.querySelectorAll(".pp-tg").forEach(function (b) {
                var on = b === btn;
                b.classList.toggle("active", on);
                b.setAttribute("aria-pressed", on ? "true" : "false");
            });
            render();
        });
    });

    /* ---------- vehicle pickers ---------- */
    document.querySelectorAll(".pp-pill").forEach(function (p) {
        p.addEventListener("click", function () { setVehicle(p.getAttribute("data-vehicle")); });
    });
    document.querySelectorAll(".pp-veh").forEach(function (c) {
        c.addEventListener("click", function () { setVehicle(c.getAttribute("data-vehicle")); });
    });

    /* ---------- banner rotating word ---------- */
    var rotator = document.getElementById("pp-rotator");
    if (rotator && !reduceMotion) {
        var words = ["every ride.", "every car.", "every van.", "every truck.", "every EV.", "every classic.", "every caravan."];
        var idx = 0;
        setInterval(function () {
            var span = rotator.querySelector("span");
            span.classList.add("out");
            setTimeout(function () {
                idx = (idx + 1) % words.length;
                span.textContent = words[idx];
                span.classList.remove("out");
                span.classList.add("in-start");
                void span.offsetWidth;
                span.classList.remove("in-start");
            }, 450);
        }, 2400);
    }

    /* ---------- scroll reveal ---------- */
    var revealEls = document.querySelectorAll(".pp-reveal");
    if ("IntersectionObserver" in window && !reduceMotion) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add("in");
                    io.unobserve(e.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
        revealEls.forEach(function (el) { io.observe(el); });
    } else {
        revealEls.forEach(function (el) { el.classList.add("in"); });
    }

    /* ---------- vehicle card spotlight ---------- */
    if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
        document.querySelectorAll(".pp-veh").forEach(function (card) {
            card.addEventListener("mousemove", function (e) {
                var r = card.getBoundingClientRect();
                card.style.setProperty("--mx", (e.clientX - r.left) + "px");
                card.style.setProperty("--my", (e.clientY - r.top) + "px");
            });
        });
    }

    /* ---------- FAQ accordion ---------- */
    document.querySelectorAll(".pp-q").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var item = btn.closest(".pp-qa");
            var open = item.classList.toggle("open");
            btn.setAttribute("aria-expanded", open ? "true" : "false");
        });
    });

    /* initial state */
    render();
})();

// ================AUTH (LOGIN & SIGN UP)===========================//

/* =========================================
   SPOTLY - LOGIN & SIGN UP
   Runs only on pages with <body data-page="auth">.
   Image fallback, dark / light theme, role switch, password show/hide,
   strength meter, validation, loading + redirect, button ripple, card tilt.
   NOTE: front-end only. Connect the submit handlers to your backend.
========================================= */
(function () {
    "use strict";

    var body = document.body;
    if (!body || body.dataset.page !== "auth") return;

    /* ==== DEFAULT IMAGE URL ====
       Used when the local photo (assets/img/auth-login.jpg, auth-signup.jpg,
       car-luxury-real.png) is missing. Replace this link with your own image URL. */
    var AUTH_DEFAULT_IMAGE_URL = "../assets/images/car-luxury-real.png";

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- 1. images: local file first, default URL if missing ---------- */
    document.querySelectorAll("img[data-src]").forEach(function (img) {
        img.addEventListener("error", function () {
            if (img.dataset.fallbackUsed) { img.style.visibility = "hidden"; return; }
            img.dataset.fallbackUsed = "1";
            img.src = img.dataset.remote || AUTH_DEFAULT_IMAGE_URL;
        });
        img.src = img.dataset.src;
    });

    /* ---------- 2. shared dark / light theme ---------- */
    var savedAuthTheme = "dark";
    try { savedAuthTheme = localStorage.getItem("spotly_theme") || "dark"; } catch (e) {}
    document.documentElement.setAttribute("data-theme", savedAuthTheme === "light" ? "light" : "dark");

    /* ---------- 3. toast ---------- */
    var toastEl = document.querySelector(".ax-toast");
    var toastTimer = null;

    function toast(msg, type) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.className = "ax-toast is-show " + (type || "");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 2800);
    }

    /* ---------- 4. field errors ---------- */
    function setError(field, msg) {
        var small = field.querySelector(".ax-err");
        field.classList.toggle("is-invalid", !!msg);
        if (small) small.textContent = msg || "";
        return !msg;
    }

    // clear an error as soon as the person edits that field
    document.querySelectorAll(".ax-field input").forEach(function (input) {
        input.addEventListener("input", function () {
            setError(input.closest(".ax-field"), "");
        });
    });

    /* ---------- 5. password show / hide ---------- */
    document.querySelectorAll(".ax-eye").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var input = document.getElementById(btn.dataset.for);
            if (!input) return;
            var show = input.type === "password";
            input.type = show ? "text" : "password";
            btn.querySelector("i").className = show ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
            btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        });
    });

    /* ---------- 6. button ripple + placeholder links ---------- */
    document.querySelectorAll(".ax-btn, .ax-social-btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
            if (reduceMotion) return;
            var r = btn.getBoundingClientRect();
            var size = Math.max(r.width, r.height);
            var dot = document.createElement("span");
            dot.className = "ax-ripple";
            dot.style.width = dot.style.height = size + "px";
            dot.style.left = (e.clientX - r.left - size / 2) + "px";
            dot.style.top = (e.clientY - r.top - size / 2) + "px";
            btn.appendChild(dot);
            setTimeout(function () { dot.remove(); }, 650);
        });
    });

    document.querySelectorAll('.ax-social-btn, .ax-link[href="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
            e.preventDefault();
            toast("Connect this option in your backend to continue.");
        });
    });

    /* ---------- 7. role switch (login) ---------- */
    var currentRole = "customer";
    document.querySelectorAll("[data-role]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            currentRole = btn.dataset.role;
            document.querySelectorAll("[data-role]").forEach(function (b) {
                var on = b === btn;
                b.classList.toggle("is-on", on);
                b.setAttribute("aria-pressed", on ? "true" : "false");
            });
        });
    });

    /* ---------- 8. loading + redirect helper ---------- */
    function submitState(btn, on) {
        btn.classList.toggle("is-loading", on);
        btn.disabled = on;
    }

    /* ---------- 9. LOGIN ---------- */
    var loginForm = document.getElementById("login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", function (e) {
            e.preventDefault();
            var email = document.getElementById("li-email");
            var pass = document.getElementById("li-password");
            var emailVal = email.value.trim();

            var okEmail = setError(email.closest(".ax-field"),
                !emailVal ? "Please enter your email." :
                !EMAIL_RE.test(emailVal) ? "Enter a valid email address." : "");
            var okPass = setError(pass.closest(".ax-field"),
                !pass.value ? "Please enter your password." :
                pass.value.length < 6 ? "Password must be at least 6 characters." : "");

            if (!okEmail || !okPass) return;

            var btn = loginForm.querySelector(".ax-btn");
            submitState(btn, true);

            /* remember who signed in (dashboard.js reads "spotly-user" = {name, role}); replace with your real API session */
            try {
                var nm = emailVal.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
                localStorage.setItem("spotly-user", JSON.stringify({ name: nm, email: emailVal, role: currentRole === "admin" ? "admin" : "customer" }));
            } catch (err) {}

            setTimeout(function () {
                toast("Welcome back! Taking you to your dashboard…", "is-ok");
                setTimeout(function () {
                    window.location.href = currentRole === "admin" ? "admin-dashboard.html" : "user-dashboard.html";
                }, 900);
            }, 1200);
        });
    }

    /* ---------- 10. SIGN UP: strength meter ---------- */
    var signupForm = document.getElementById("signup-form");
    var suPass = document.getElementById("su-password");

    function passwordScore(v) {
        var s = 0;
        if (v.length >= 8) s++;
        if (/[A-Za-z]/.test(v) && /\d/.test(v)) s++;
        if (/[^A-Za-z0-9]/.test(v)) s++;
        if (v.length >= 12) s++;
        return s;
    }

    if (signupForm && suPass) {
        var bars = document.querySelectorAll(".ax-strength i");
        var hint = document.querySelector(".ax-strength-txt");
        var LABELS = ["", "Weak password", "Fair password", "Good password", "Strong password"];

        var paintStrength = function () {
            var v = suPass.value;
            var level = v ? Math.max(1, passwordScore(v)) : 0;
            bars.forEach(function (bar, i) {
                bar.className = i < level ? "on lvl-" + level : "";
            });
            if (hint) {
                hint.textContent = v ? LABELS[level] : "Use 8+ characters with a mix of letters, numbers and symbols.";
            }
        };
        suPass.addEventListener("input", paintStrength);

        /* ---------- 11. SIGN UP: submit ---------- */
        signupForm.addEventListener("submit", function (e) {
            e.preventDefault();
            var name = document.getElementById("su-name");
            var email = document.getElementById("su-email");
            var confirm = document.getElementById("su-confirm");
            var terms = document.getElementById("su-terms");

            var okName = setError(name.closest(".ax-field"),
                name.value.trim().length < 2 ? "Enter your full name." : "");
            var okEmail = setError(email.closest(".ax-field"),
                !EMAIL_RE.test(email.value.trim()) ? "Enter a valid email address." : "");
            var okPass = setError(suPass.closest(".ax-field"),
                suPass.value.length < 8 || !/[A-Za-z]/.test(suPass.value) || !/\d/.test(suPass.value)
                    ? "Use 8+ characters with letters and numbers." : "");
            var okConfirm = setError(confirm.closest(".ax-field"),
                confirm.value !== suPass.value ? "Passwords do not match." : "");

            if (!terms.checked) toast("Please accept the Terms & Privacy to continue.", "is-err");

            if (!okName || !okEmail || !okPass || !okConfirm || !terms.checked) return;

            var btn = signupForm.querySelector(".ax-btn");
            submitState(btn, true);

            try { localStorage.setItem("spotly-user", JSON.stringify({ name: name.value.trim(), email: email.value.trim(), role: "customer" })); } catch (err) {}

            setTimeout(function () {
                toast("Account created! Welcome to SPOTLY.", "is-ok");
                setTimeout(function () {
                    window.location.href = "user-dashboard.html";
                }, 900);
            }, 1200);
        });
    }

    /* ---------- 12. card tilt (mouse only, skipped for reduced motion) ---------- */
    var tiltCard = document.querySelector("[data-tilt]");
    var canTilt = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

    if (tiltCard && canTilt && !reduceMotion) {
        tiltCard.addEventListener("pointermove", function (e) {
            var r = tiltCard.getBoundingClientRect();
            var x = (e.clientX - r.left) / r.width - 0.5;
            var y = (e.clientY - r.top) / r.height - 0.5;
            tiltCard.style.transform = "perspective(1200px) rotateX(" + (-y * 4).toFixed(2) + "deg) rotateY(" + (x * 5).toFixed(2) + "deg)";
        });
        tiltCard.addEventListener("pointerleave", function () {
            tiltCard.style.transform = "";
        });
    }
})();


/* ===== MERGED FROM site-images.js ===== */
/* =========================================
   SPOTLY - REAL PHOTO LOADER
   Every photo on the site is an <img data-photo="key">.
   1) It first tries YOUR file:  assets/images/<file>
   2) If that file doesn't exist, it uses the default stock URL below.
   3) If both fail, the image hides (the page keeps its gradient background).
   To change a photo: drop your own file in assets/images/ with the
   same name, or replace the default URL here.  [file, keywords, width, height, seed]
========================================= */
(function () {
    "use strict";

    /* ==== DEFAULT IMAGE ====
       Used for every photo whose file is NOT in assets/images/.
       Change this one link to update the default everywhere. */
    var DEFAULT_IMAGE_URL = "../assets/images/home2.3.jpg";

    var LOCAL = "../assets/images/";
    /* Every location / vehicle photo: [file in assets/images/, online copy used until that file exists] */
    var OWN = {
        /* Locations: use real parking-facility photographs from this project */
        "lc-ny": ["home2.3.jpg", "../assets/images/home2.3.jpg"],
        "lc-la": ["park8.jpg", "../assets/images/park8.jpg"],
        "lc-chi": ["park1.4.jpg", "../assets/images/park1.4.jpg"],
        "lc-hou": ["park7.png", "../assets/images/park7.png"],
        "lc-mia": ["park3.5.jpg", "../assets/images/park3.5.jpg"],
        "lc-sea": ["home2.4.jpg", "../assets/images/home2.4.jpg"],
        "lc-den": ["home2.5.jpg", "../assets/images/home2.5.jpg"],
        "lc-atl": ["park1.jpeg", "../assets/images/park1.jpeg"],
        "lc-phx": ["park4.jpg", "../assets/images/park4.jpg"],

        /* Vehicle bays */
        "veh-cycle": ["park2.webp", "../assets/images/park2.webp"],
        "veh-scooter": ["about-service-bike.png", "../assets/images/about-service-bike.png"],
        "veh-bike": ["5s-NhaXeHaiBanh.jpg", "../assets/images/5s-NhaXeHaiBanh.jpg"],
        "veh-car": ["park1.jpeg", "../assets/images/park1.jpeg"],
        "veh-van": ["park7.png", "../assets/images/park7.png"],
        "veh-truck": ["park3.7.jpg", "../assets/images/park3.7.jpg"],
        "veh-lorry": ["park11.jpg", "../assets/images/park11.jpg"],
        "lc-amenities": ["home2.3.jpg", "../assets/images/home2.3.jpg"],
        "lc-cta": ["park8.jpg", "../assets/images/park8.jpg"]
    };
        var PHOTOS = {
        "hero-home1":       ["hero-home1.jpg",       "parking,garage,cars", 1800, 1000, 11],
        "hero-home2":       ["hero-home2.jpg",       "luxury,car,night",    1800, 1000, 12],
        "hero-contact":     ["hero-contact.jpg",     "parking,lot,city",    1800, 1000, 13],
        "hero-pricing":     ["hero-pricing.jpg",     "parking,garage",      1800, 1000, 14],
        "hero-plans":       ["hero-plans.jpg",       "parking,garage,cars", 1800, 1000, 15],
        "plans-visual":     ["plans-visual.jpg",     "parking,cars,garage", 1200, 960,  16],
        "storage-facility": ["storage-facility.jpg", "car,storage,garage",  1200, 1000, 17],
        "veh-motorcycle":   ["veh-motorcycle.jpg",   "motorcycle,road",     900,  600,  20],
        "plan-bike":        ["plan-bike.jpg",        "motorcycle,parked",   900,  600,  21],
        "plan-hatch":       ["plan-hatch.jpg",       "hatchback,car",       900,  600,  22],
        "plan-suv":         ["plan-suv.jpg",         "suv,car",             900,  600,  23],
        "plan-luxury":      ["plan-luxury.jpg",      "luxury,car",          900,  600,  24],
        "plan-ev":          ["plan-ev.jpg",          "electric,car,charging", 900, 600, 25],
        "plan-van":         ["plan-van.jpg",         "delivery,van",        900,  600,  26],
        "plan-truck":       ["plan-truck.jpg",       "truck,trailer",       900,  600,  27],
        "plan-rv":          ["plan-rv.jpg",          "caravan,motorhome",   900,  600,  28],
        "plan-classic":     ["plan-classic.jpg",     "classic,car,garage",  900,  600,  29],
        "auth-login":       ["auth-login.jpg",       "luxury,car,parking",  1000, 1200, 31],
        "auth-signup":      ["auth-signup.jpg",      "parking,garage,city", 1000, 1200, 32],

        /* Home Classic (pages/home1.html) */
        "home1-about":      ["home1-about.jpg",      "parking,garage,interior", 1200, 1000, 41],
        "home1-svc-car":    ["home1-svc-car.jpg",    "car,parking,garage",      900,  700,  42],
        "home1-svc-bike":   ["home1-svc-bike.jpg",   "motorcycle,parking",      900,  700,  43],
        "home1-svc-storage":["home1-svc-storage.jpg","car,storage,warehouse",   900,  700,  44],
        "home1-gal-1":      ["home1-gal-1.jpg",      "parking,garage,indoor",   1000, 1000, 45],
        "home1-gal-2":      ["home1-gal-2.jpg",      "parking,garage,lights",   900,  600,  46],
        "home1-gal-3":      ["home1-gal-3.jpg",      "parking,lot,cars",        900,  600,  47],
        "home1-gal-4":      ["home1-gal-4.jpg",      "suv,car,parking",         900,  600,  48],
        "home1-cta":        ["home1-cta.jpg",        "parking,garage,car",      1800, 900,  49],

        /* About Us (pages/about.html) */
        "about-hero":     ["about-hero.jpg",     "parking,garage,city",      1800, 1000, 51],
        "about-story-1":  ["about-story-1.jpg",  "parking,lot,evening",      1000, 800,  52],
        "about-story-2":  ["about-story-2.jpg",  "garage,interior,cars",     900,  900,  53],
        "about-banner":   ["about-banner.jpg",   "parking,garage,night",     1800, 1000, 54],
        "about-team-1":   ["about-team-1.jpg",   "portrait,man,business",    600,  750,  55],
        "about-team-2":   ["about-team-2.jpg",   "portrait,woman,business",  600,  750,  56],
        "about-team-3":   ["about-team-3.jpg",   "portrait,man,engineer",    600,  750,  57],
        "about-team-4":   ["about-team-4.jpg",   "portrait,woman,professional", 600, 750, 58],
        "about-avatar-1": ["about-avatar-1.jpg", "portrait,man",             200,  200,  59],
        "about-avatar-2": ["about-avatar-2.jpg", "portrait,woman",           200,  200,  60],
        "about-avatar-3": ["about-avatar-3.jpg", "portrait,man,smile",       200,  200,  61],
        "about-avatar-4": ["about-avatar-4.jpg", "portrait,woman,smile",     200,  200,  62],
        "about-park-gate":["about-park-gate.jpg","parking,gate,barrier,car", 1000, 1200, 63],

        /* Page banners + vehicle types (all vehicle kinds, not only cars) */
        "ban-about":      ["ban-about.jpg",      "parking,lot,city,night",   1800, 1000, 71],
        "ban-plans":      ["ban-plans.jpg",      "parking,garage,cars",      1800, 1000, 72],
        "ban-locations":  ["ban-locations.jpg",  "parking,city,aerial",      1800, 1000, 73],
        "ban-pricing":    ["ban-pricing.jpg",    "parking,garage,vehicles",  1800, 1000, 74],
        "ban-contact":    ["ban-contact.jpg",    "parking,customer,service", 1800, 1000, 75],
        "veh-bike":       ["veh-bike.jpg",       "motorcycle,parked,street", 900,  700,  81],
        "veh-cycle":      ["veh-cycle.jpg",      "bicycle,city,parked",      900,  700,  82],
        "veh-scooter":    ["veh-scooter.jpg",    "scooter,city,parked",      900,  700,  83],
        "veh-car":        ["veh-car.jpg",        "car,parking,garage",       900,  700,  84],
        "veh-van":        ["veh-van.jpg",        "van,delivery,parking",     900,  700,  85],
        "veh-truck":      ["veh-truck.jpg",      "truck,parking,depot",      900,  700,  86],
        "veh-lorry":      ["veh-lorry.jpg",      "lorry,truck,road",         900,  700,  87],
        "loc-1":          ["loc-1.jpg",          "parking,garage,downtown",  900,  600,  91],
        "loc-2":          ["loc-2.jpg",          "parking,lot,airport",      900,  600,  92],
        "loc-3":          ["loc-3.jpg",          "parking,street,shops",     900,  600,  93],

        /* Locations page (pages/locations.html) - USA */
        "lc-hero-1":      ["lc-hero-1.jpg",      "parking,garage,city",      900,  1100, 101],
        "lc-hero-2":      ["lc-hero-2.jpg",      "motorcycle,parked,street", 800,  600,  102],
        "lc-hero-3":      ["lc-hero-3.jpg",      "truck,parking,depot",      800,  600,  103],
        "lc-ny":          ["lc-ny.jpg",          "new,york,parking,garage",  900,  700,  104],
        "lc-la":          ["lc-la.jpg",          "los,angeles,parking",      900,  700,  105],
        "lc-chi":         ["lc-chi.jpg",         "chicago,parking,garage",   900,  700,  106],
        "lc-hou":         ["lc-hou.jpg",         "houston,truck,parking",    900,  700,  107],
        "lc-mia":         ["lc-mia.jpg",         "miami,parking,cars",       900,  700,  108],
        "lc-sea":         ["lc-sea.jpg",         "seattle,parking,garage",   900,  700,  109],
        "lc-den":         ["lc-den.jpg",         "denver,parking,lot",       900,  700,  110],
        "lc-atl":         ["lc-atl.jpg",         "atlanta,parking,garage",   900,  700,  111],
        "lc-phx":         ["lc-phx.jpg",         "phoenix,parking,covered",  900,  700,  112],
        "lc-amenities":   ["lc-amenities.jpg",   "parking,garage,lights",    1800, 1000, 113],
        "lc-cta":         ["lc-cta.jpg",         "parking,lot,sunset",       1800, 1000, 114],

        /* Parking Plans page (pages/parking-plans.html) - drop your file in assets/images/ with the same name */
        "pk-hero":        ["pk-hero.jpg",        "parking,garage,cars",      900,  1100, 201],
        "pk-cycle":       ["pk-cycle.jpg",       "bicycle,rack,parking",     1000, 800,  202],
        "pk-scooter":     ["pk-scooter.jpg",     "scooter,parked,city",      1000, 800,  203],
        "pk-bike":        ["pk-bike.jpg",        "motorcycle,parked",        1000, 800,  204],
        "pk-car":         ["pk-car.jpg",         "car,parking,garage",       1000, 800,  205],
        "pk-van":         ["pk-van.jpg",         "delivery,van,depot",       1000, 800,  206],
        "pk-truck":       ["pk-truck.jpg",       "truck,yard,trailer",       1000, 800,  207],
        "pk-covered":     ["pk-covered.jpg",     "chicago,parking,garage",   1200, 1000, 208],
        "pk-open":        ["pk-open.jpg",        "phoenix,parking,lot",      900,  700,  209],
        "pk-indoor":      ["pk-indoor.jpg",      "denver,vehicle,storage",   900,  700,  210],
        "pk-yard":        ["pk-yard.jpg",        "houston,truck,yard",       1200, 700,  211],
        "pk-security":    ["pk-security.jpg",    "parking,garage,night",     1800, 1000, 212],
        "pk-cta":         ["pk-cta.jpg",         "parking,lot,sunset",       1200, 1000, 213]
    };

    function remote(key) { return OWN[key] ? OWN[key][1] : DEFAULT_IMAGE_URL; }

    function hook(img) {
        if (img.__photo) return;
        var p = PHOTOS[img.getAttribute("data-photo")];
        if (!p) return;
        img.__photo = 1;
        var stage = 0;
        img.decoding = "async";
        img.addEventListener("error", function () {
            if (stage === 0) { stage = 1; img.src = remote(img.getAttribute("data-photo")); }
            else { img.classList.add("is-missing"); }
        });
        img.addEventListener("load", function () { img.classList.remove("is-missing"); img.classList.add("is-loaded"); });
        var k = img.getAttribute("data-photo"); img.src = LOCAL + (OWN[k] ? OWN[k][0] : p[0]);
    }

    function apply(root) {
        (root || document).querySelectorAll("img[data-photo]").forEach(hook);
    }

    window.SpotlyPhotos = { apply: apply, map: PHOTOS };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(); });
    else apply();
})();


})();


/* =====================================================================
   SCROLL ANIMATIONS - manual use: data-anim="fade-up|fade-down|fade-left|fade-right|zoom-in|zoom-out|flip-up|blur-in"
   data-anim-delay="0..8" (x90ms or ms) / data-anim-duration="900"
   ===================================================================== */
/* SPOTLY - unified scroll animation engine (fade-up, fade-left/right, zoom-in ...)
   - Honours prefers-reduced-motion
   - Leaves existing page systems alone (ab-fx, lx-rv, lc-reveal, cn-reveal, pp-reveal, reveal-*)
   - Manual control: data-anim / data-anim-delay / data-anim-duration (see animations.css) */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pg = document.body && document.body.dataset.page;
  if (pg === 'auth' || pg === 'dashboard') return;
  if (!('IntersectionObserver' in window) || reduce) return;

  var STEP = 90, MAX_STAGGER = 6;
  var SECTION_SEL = '.site-section, .pv-section';
  var HERO_SEL = '.pb-banner, .cn-banner, .hx, .hy, .ax-visual, .ax-form-section';
  var OWN_SEL = '[data-anim], .ab-fx, .lx-rv, .lc-reveal, .lc-reveal-zoom, .cn-reveal, .pp-reveal, .pp-reveal-left, .pp-reveal-right, .pp-reveal-zoom, .reveal-up, .reveal-left, .reveal-right';
  var HEADER_SEL = '.section-header, .pv-section-header, .pv-heading, .sec-head';
  var SKIP_TAGS = /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT|BR)$/;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      reveal(el);
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -2% 0px' });

  function reveal(el) {
    var d = el.getAttribute('data-anim-delay');
    if (d !== null && d !== '') {
      var n = parseFloat(d);
      el.style.setProperty('--sa-delay', (n <= 12 ? n * STEP : n) + 'ms');
    }
    var dur = el.getAttribute('data-anim-duration');
    if (dur) el.style.setProperty('--sa-d', parseFloat(dur) + 'ms');
    el.classList.add('sa-in');
    /* once finished, hand the element back to its own CSS so hover effects etc. work normally */
    var total = (parseFloat(dur) || 800) + (parseFloat(el.style.getPropertyValue('--sa-delay')) || 0) + 150;
    setTimeout(function () {
      el.removeAttribute('data-anim');
      el.classList.remove('sa-in');
      el.style.removeProperty('--sa-delay');
      el.style.removeProperty('--sa-d');
    }, total);
  }

  function tag(el, type, i) {
    if (!el || el.__saInit || el.matches(OWN_SEL) || el.closest(OWN_SEL.replace('[data-anim], ', '')) ) return;
    el.__saInit = true;
    el.setAttribute('data-anim', type);
    if (i) el.setAttribute('data-anim-delay', Math.min(i, MAX_STAGGER));
    io.observe(el);
  }

  function visible(el) {
    if (SKIP_TAGS.test(el.tagName)) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.position !== 'fixed' && cs.visibility !== 'hidden';
  }

  function cols(cs) {
    var t = cs.gridTemplateColumns;
    return t && t !== 'none' ? t.split(' ').length : 0;
  }

  function isMedia(el) {
    return el.matches('figure, picture, img, .gallery-item, [class*="image"], [class*="photo"]') ||
      (el.firstElementChild && el.firstElementChild.tagName === 'IMG');
  }

  function processContainer(box) {
    var kids = Array.prototype.filter.call(box.children, visible);
    kids.forEach(function (kid) {
      if (kid.matches(OWN_SEL) || kid.querySelector(':scope > .ab-fx, :scope > .lx-rv')) return;
      if (kid.matches(HEADER_SEL)) { tag(kid, 'fade-up'); return; }
      var cs = getComputedStyle(kid);
      var items = Array.prototype.filter.call(kid.children, visible);
      var isGrid = cs.display.indexOf('grid') > -1 && cols(cs) > 1 && items.length > 1;
      var isFlexRow = cs.display.indexOf('flex') > -1 && cs.flexDirection.indexOf('row') === 0 && items.length > 1;
      if (isGrid || isFlexRow) {
        if (items.length === 2 && (isGrid ? cols(cs) === 2 : true) && !kid.matches('[class*="grid-"]')) {
          /* split layout: copy slides in from one side, media from the other */
          var mediaFirst = isMedia(items[0]);
          tag(items[0], mediaFirst ? 'zoom-in' : 'fade-right');
          tag(items[1], isMedia(items[1]) ? 'zoom-in' : 'fade-left', 1);
        } else {
          items.forEach(function (it, i) {
            var t = it.matches('.featured, [class*="featured"], [class*="popular"]') ? 'zoom-in' : (isMedia(it) ? 'zoom-in' : 'fade-up');
            tag(it, t, i % 4);
          });
        }
      } else {
        tag(kid, isMedia(kid) ? 'zoom-in' : 'fade-up');
      }
    });
  }

  function scan(scope) {
    scope = scope || document;
    /* explicit attributes first */
    Array.prototype.forEach.call(scope.querySelectorAll('[data-anim]'), function (el) {
      if (el.__saInit) return;
      el.__saInit = true;
      io.observe(el);
    });
    if (scope !== document) return;
    Array.prototype.forEach.call(document.querySelectorAll(SECTION_SEL), function (sec) {
      if (sec.matches(HERO_SEL) || sec.closest(HERO_SEL)) return;
      var box = sec.querySelector(':scope > .section-container, :scope > .pv-container, :scope > .container') || sec;
      processContainer(box);
    });
  }

  function flushVisible() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-anim]:not(.sa-in)'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) { io.unobserve(el); reveal(el); }
    });
  }
  var flushT;
  window.addEventListener('scroll', function () { clearTimeout(flushT); flushT = setTimeout(flushVisible, 160); }, { passive: true });
  window.addEventListener('load', function () { setTimeout(flushVisible, 400); });

  function start() {
    root.classList.add('sa-on');
    scan(document);
  }
  window.SpotlyAnim = { scan: function (scope) { root.classList.add('sa-on'); scan(scope); } };

  /* safety net: never leave content hidden if something goes wrong */
  window.addEventListener('beforeprint', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-anim]'), function (el) { el.classList.add('sa-in'); });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


/* =====================================================================
   SPOTLY FOOTER (address / phone / hours can be edited below)
   ===================================================================== */
/* SPOTLY shared footer (dark + light, responsive) + back-to-top. Public pages only. */
(function () {
  'use strict';
  var file = (location.pathname || '').toLowerCase().split('/').pop();
  var excluded = ['login.html', 'signup.html', 'admin-dashboard.html', 'user-dashboard.html'];
  if (excluded.indexOf(file) !== -1 || (document.body && (document.body.dataset.page === 'auth' || document.body.dataset.page === 'dashboard'))) return;
  if (document.querySelector('.spotly-footer')) return;

  var S = function (d, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>';
  };
  var ICON = {
    pin: S('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>'),
    mail: S('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>'),
    phone: S('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    cal: S('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="m9 15 2 2 4-4"/>'),
    up: S('<path d="M12 19V5M5 12l7-7 7 7"/>'),
    parking: S('<circle cx="12" cy="12" r="9"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>'),
    car: S('<path d="M5 16V12l1.6-4.2A2 2 0 0 1 8.5 6.5h7a2 2 0 0 1 1.9 1.3L19 12v4"/><path d="M3.5 12h17M5 16h14v2.5H5z"/><circle cx="8" cy="14" r=".6" fill="currentColor"/><circle cx="16" cy="14" r=".6" fill="currentColor"/>'),
    bike: S('<circle cx="6" cy="16" r="3.2"/><circle cx="18" cy="16" r="3.2"/><path d="M6 16l3-6h4l3 6M9 10 8 7H6M13 10l1.5-3H17"/>'),
    ev: S('<path d="M5 16V12l1.6-4.2A2 2 0 0 1 8.5 6.5h7a2 2 0 0 1 1.9 1.3L19 12v4M4 16h16v2.5H4z"/><path d="m12.5 8.5-2 3h3l-2 3"/>'),
    fb: S('<path d="M14 8h2.5V4.5H14a3.5 3.5 0 0 0-3.5 3.5v2H8V13.5h2.5V20H14v-6.5h2.4l.6-3.5H14V8z"/>'),
    ig: S('<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".8" fill="currentColor"/>'),
    "in": S('<path d="M7 10v7M7 7v.01M11 17v-7M11 13a3 3 0 0 1 6 0v4"/><rect x="3.5" y="3.5" width="17" height="17" rx="3"/>'),
    yt: S('<rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor"/>')
  };

  var footer = document.createElement('footer');
  footer.className = 'spotly-footer';
  footer.setAttribute('aria-label', 'SPOTLY website footer');
  footer.innerHTML =
    '<div class="sf-container">' +
      '<div class="sf-grid">' +
        '<section class="sf-brand" aria-label="About SPOTLY" data-anim="fade-up">' +
          '<a class="sf-logo" href="index.html" aria-label="SPOTLY home"><span class="sf-logo-mark"><b>P</b></span><span class="sf-word">SPOT<span>LY</span></span></a>' +
          '<p>Smarter parking and secure vehicle storage, designed around your journey. Find a convenient bay, choose the right plan and park with confidence.</p>' +
          '<div class="sf-hours"><span class="sf-hours-ic">' + ICON.cal + '</span><div><strong>Office: Mon - Sat</strong><span>9:00 AM - 6:00 PM</span></div></div>' +
        '</section>' +
        '<nav aria-label="Explore SPOTLY" data-anim="fade-up" data-anim-delay="1"><h2 class="sf-title">Explore</h2><div class="sf-links">' +
          '<a href="index.html">Home</a><a href="about.html">About Us</a><a href="parking%20plans.html">Parking Plans</a><a href="pricing.html">Pricing</a><a href="location.html">Locations</a><a href="contact.html">Contact Us</a>' +
        '</div></nav>' +
        '<nav aria-label="Parking services" data-anim="fade-up" data-anim-delay="2"><h2 class="sf-title">Parking Services</h2><div class="sf-links">' +
          '<a href="parking%20plans.html">Car &amp; SUV Parking</a><a href="parking%20plans.html">Two-Wheeler Parking</a><a href="parking%20plans.html">Van &amp; Truck Storage</a><a href="parking%20plans.html">EV Charging Bays</a><a href="location.html">Find a Facility</a><a href="pricing.html">Monthly Parking Plans</a>' +
        '</div></nav>' +
        '<section class="sf-contact" aria-label="Contact" data-anim="fade-up" data-anim-delay="3"><h2 class="sf-title">Reach Us</h2>' +
          '<ul class="sf-reach">' +
            '<li><span class="sf-ic">' + ICON.pin + '</span><span>Your street address, City</span></li>' +
            '<li><a href="mailto:hello@spotly.com"><span class="sf-ic">' + ICON.mail + '</span>hello@spotly.com</a></li>' +
            '<li><a href="tel:+000000000000"><span class="sf-ic">' + ICON.phone + '</span>+00 000 000 0000</a></li>' +
          '</ul>' +
          '<div class="sf-badges" aria-label="Vehicle types we park">' +
            '<a href="parking%20plans.html" class="sf-badge" title="Parking" aria-label="Parking plans">' + ICON.parking + '</a>' +
            '<a href="parking%20plans.html" class="sf-badge" title="Car &amp; SUV" aria-label="Car and SUV parking">' + ICON.car + '</a>' +
            '<a href="parking%20plans.html" class="sf-badge" title="Two-wheeler" aria-label="Two-wheeler parking">' + ICON.bike + '</a>' +
            '<a href="parking%20plans.html" class="sf-badge" title="EV charging" aria-label="EV charging bays">' + ICON.ev + '</a>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="sf-bottom" data-anim="fade-up">' +
        '<p class="sf-copy">© <span data-sf-year></span> SPOTLY. All rights reserved.</p>' +
        '<div class="sf-social" aria-label="Social links">' +
          '<a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">' + ICON.fb + '</a>' +
          '<a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">' + ICON.ig + '</a>' +
          '<a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">' + ICON['in'] + '</a>' +
          '<a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="YouTube">' + ICON.yt + '</a>' +
        '</div>' +
      '</div>' +
    '</div>';

  var main = document.querySelector('main');
  if (main) main.insertAdjacentElement('afterend', footer);
  else document.body.appendChild(footer);

  var year = footer.querySelector('[data-sf-year]');
  if (year) year.textContent = new Date().getFullYear();

  var top = document.createElement('button');
  top.type = 'button';
  top.className = 'sf-backtop';
  top.setAttribute('aria-label', 'Back to top');
  top.setAttribute('title', 'Back to top');
  top.innerHTML = '<i class="sf-spark" aria-hidden="true"></i>' + ICON.up;
  document.body.appendChild(top);
  function update() { top.classList.toggle('is-visible', window.scrollY > 320); }
  window.addEventListener('scroll', update, { passive: true });
  top.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  update();
  if (window.SpotlyAnim && window.SpotlyAnim.scan) window.SpotlyAnim.scan(footer);
})();

