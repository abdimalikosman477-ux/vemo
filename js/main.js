/* =====================================================================
   VEMO Road Map site: motion + behaviour.
   Settings (Selar link, price, social links) live at the top of index.html.
   ===================================================================== */
(function () {
  "use strict";

  var CFG = Object.assign({ STORE_LINK: "", PRICE: "$4.99" }, window.VEMO || {});
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------------
     Settings → page
     ------------------------------------------------------------------ */
  var link = String(CFG.STORE_LINK || "").trim();
  var hasLink = /^https?:\/\//i.test(link);
  $$("[data-buy]").forEach(function (a) {
    if (hasLink) {
      a.href = link;
    } else {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        toast("Checkout opens very soon. Check back shortly!");
      });
    }
  });
  if (CFG.PRICE) $$("[data-price]").forEach(function (el) { el.textContent = CFG.PRICE; });
  [["[data-tiktok]", CFG.TIKTOK_URL], ["[data-instagram]", CFG.INSTAGRAM_URL]].forEach(function (pair) {
    $$(pair[0]).forEach(function (a) {
      if (pair[1]) a.href = pair[1];
      else a.removeAttribute("href");
    });
  });
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Amazon UI concept: swap the placeholder for the real video once a file is set */
  if (CFG.AMAZON_CONCEPT_VIDEO) {
    var media = $("#conceptCard .work-media");
    if (media) {
      media.classList.remove("concept");
      media.innerHTML = '<video data-autoplay muted loop playsinline preload="none"' +
        (CFG.AMAZON_CONCEPT_POSTER ? ' poster="' + CFG.AMAZON_CONCEPT_POSTER + '"' : "") +
        ' aria-label="Amazon UI concept video"><source src="' + CFG.AMAZON_CONCEPT_VIDEO + '" type="video/mp4"></video>';
    }
  }

  /* ------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------ */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ------------------------------------------------------------------
     Nav: solid after scrolling, hides on the way down, back on the way up
     ------------------------------------------------------------------ */
  var nav = $("#nav"), lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("scrolled", y > 10);
    nav.classList.toggle("hide", y > lastY && y > 320);
    lastY = y;
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------
     Sticky buy bar (phones): after the hero button, until the price section
     ------------------------------------------------------------------ */
  var buybar = $("#buybar");
  var heroCtaPassed = false, atBuy = false;
  function updateBar() { buybar.classList.toggle("show", heroCtaPassed && !atBuy); }
  if ("IntersectionObserver" in window && buybar) {
    new IntersectionObserver(function (en) {
      var e = en[0];
      heroCtaPassed = !e.isIntersecting && e.boundingClientRect.top < 0;
      updateBar();
    }).observe($(".hero-cta"));
    new IntersectionObserver(function (en) {
      var e = en[0];
      atBuy = e.isIntersecting || e.boundingClientRect.top < 0;
      updateBar();
    }, { rootMargin: "0px 0px -20% 0px" }).observe($("#buy"));
  }

  /* ------------------------------------------------------------------
     Run CSS loops only while they are on screen (saves battery)
     ------------------------------------------------------------------ */
  if ("IntersectionObserver" in window) {
    var runIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("run", e.isIntersecting); });
    }, { rootMargin: "60px" });
    $$("[data-run]").forEach(function (el) { runIO.observe(el); });
  } else {
    $$("[data-run]").forEach(function (el) { el.classList.add("run"); });
  }

  /* Floating dots in the hero */
  var dots = $(".dots");
  if (dots) {
    for (var i = 0; i < 16; i++) {
      var d = document.createElement("span");
      d.className = "dot";
      d.style.left = (Math.random() * 100).toFixed(1) + "%";
      d.style.top = (Math.random() * 100).toFixed(1) + "%";
      d.style.animationDelay = (-Math.random() * 7).toFixed(2) + "s";
      d.style.animationDuration = (5 + Math.random() * 5).toFixed(2) + "s";
      dots.appendChild(d);
    }
  }

  /* ------------------------------------------------------------------
     Videos: play only while visible. Sound toggle on the demo.
     ------------------------------------------------------------------ */
  var videos = $$("video[data-autoplay]");
  function tryPlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if ("IntersectionObserver" in window) {
    var vidIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (v.preload === "none") v.preload = "auto"; tryPlay(v); }
        else v.pause();
      });
    }, { threshold: 0.2 });
    videos.forEach(function (v) { v.muted = true; vidIO.observe(v); });
  }
  var demoVideo = $("#demoVideo"), soundBtn = $("#soundBtn");
  if (demoVideo && soundBtn) {
    soundBtn.addEventListener("click", function () {
      var on = demoVideo.muted;
      videos.forEach(function (v) { if (v !== demoVideo) v.muted = true; });
      demoVideo.muted = !on;
      if (on) { demoVideo.currentTime = 0; tryPlay(demoVideo); }
      soundBtn.setAttribute("aria-pressed", String(on));
      $(".sound-label", soundBtn).textContent = on ? "Sound on" : "Tap for sound";
    });
  }

  /* ------------------------------------------------------------------
     FAQ accordion (works with or without GSAP)
     ------------------------------------------------------------------ */
  var G = window.gsap, ST = window.ScrollTrigger;
  function setPanel(btn, open, instant) {
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    btn.setAttribute("aria-expanded", String(open));
    if (G && !reduce && !instant) {
      G.to(panel, { height: open ? "auto" : 0, duration: open ? 0.55 : 0.4, ease: open ? "expo.out" : "power3.inOut",
        onComplete: function () { if (ST) ST.refresh(); } });
      if (open) G.fromTo(panel.firstElementChild, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "expo.out", delay: 0.05 });
    } else {
      panel.style.height = open ? "auto" : "0px";
    }
  }
  $$(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      $$(".faq-q").forEach(function (other) {
        if (other !== btn && other.getAttribute("aria-expanded") === "true") setPanel(other, false);
      });
      setPanel(btn, open);
    });
  });

  /* ------------------------------------------------------------------
     No GSAP (CDN blocked): show everything, still phone
     ------------------------------------------------------------------ */
  if (!G || !ST) {
    root.classList.add("reveal-all");
    staticPhone();
    window.__vemoReady = true;
    return;
  }

  G.registerPlugin(ST);
  window.__vemoReady = true;

  /* Reduced motion (device setting): keep fades, counters, checkmarks and the
     phone demo; drop the big moves (parallax, zooms, tilts, travel). */
  var R = reduce;
  var D = R ? 0 : 1; // distance multiplier

  /* ------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------ */
  function splitWords(el) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "sw";
            var inner = document.createElement("span"); inner.className = "swi"; inner.textContent = part;
            w.appendChild(inner); frag.appendChild(w); out.push(inner);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName.toLowerCase() !== "svg") {
          walk(n);
        }
      });
    })(el);
    return out;
  }

  /* ------------------------------------------------------------------
     Hero intro (≈1.4 s, then the phone starts its loop)
     ------------------------------------------------------------------ */
  var intro = G.timeline({ defaults: { ease: "expo.out" } });
  intro
    .fromTo("[data-hero='eyebrow']", { opacity: 0, y: 16 * D }, { opacity: 1, y: 0, duration: 0.8 }, 0.05)
    .fromTo(".hw", { opacity: 0, y: 46 * D, filter: R ? "blur(0px)" : "blur(14px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.065, clearProps: "filter" }, 0.12)
    .to(".swoosh path", { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut" }, 0.72)
    .fromTo("[data-hero='sub']", { opacity: 0, y: 20 * D }, { opacity: 1, y: 0, duration: 0.9 }, 0.55)
    .fromTo("[data-hero='cta']", { opacity: 0, y: 24 * D }, { opacity: 1, y: 0, duration: 0.9 }, 0.68)
    .fromTo("[data-hero='facts']", { opacity: 0, y: 16 * D }, { opacity: 1, y: 0, duration: 0.9 }, 0.82)
    .fromTo(".phone", { opacity: 0, y: 90 * D, rotation: 7 * D, scale: R ? 1 : 0.9 }, { opacity: 1, y: 0, rotation: 0, scale: 1, duration: 1.4 }, 0.3)
    .fromTo(".bar", { opacity: 0, xPercent: -140 * D, yPercent: 60 * D }, {
      opacity: function (i) { return [0.25, 0.55, 0.95][i]; }, xPercent: 0, yPercent: 0, duration: 1.3, stagger: 0.09
    }, 0.42);

  // Hero parallax
  if (!R) {
    G.to(".echo-bars", { yPercent: -18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    G.to(".phone-wrap", { y: -50, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    G.to(".hero-copy", { y: 60, opacity: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "center 40%", end: "bottom top", scrub: true } });
  }

  // Scroll progress
  G.to(".progress span", { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 } });

  /* ------------------------------------------------------------------
     Generic reveals
     ------------------------------------------------------------------ */
  ST.batch("[data-reveal]", {
    start: "top 90%",
    once: true,
    onEnter: function (batch) {
      G.fromTo(batch, { opacity: 0, y: 34 * D }, { opacity: 1, y: 0, duration: 0.95, ease: "expo.out", stagger: 0.08, overwrite: true });
    }
  });

  $$("[data-split]").forEach(function (el) {
    if (R) {
      G.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.9, scrollTrigger: { trigger: el, start: "top 90%", once: true } });
      return;
    }
    var words = splitWords(el);
    G.set(el, { opacity: 1 });
    G.from(words, { yPercent: 115, rotation: 4, duration: 1, ease: "expo.out", stagger: 0.06,
      scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  /* ------------------------------------------------------------------
     2. Demo: the video tilts up flat as it scrolls in
     ------------------------------------------------------------------ */
  if (!R) {
    G.fromTo(".demo-frame", { rotationX: 24, scale: 0.84, y: 70 }, {
      rotationX: 0, scale: 1, y: 0, ease: "none",
      scrollTrigger: { trigger: ".demo", start: "top 90%", end: "top 25%", scrub: 0.6 }
    });
  }

  /* ------------------------------------------------------------------
     3. How it works: progress line + steps light up
     ------------------------------------------------------------------ */
  var steps = $$("[data-step]");
  var mm = G.matchMedia();
  mm.add("(min-width: 900px)", function () {
    G.fromTo(".steps-line span", { scaleX: 0, scaleY: 1 }, {
      scaleX: 1, ease: "none",
      scrollTrigger: {
        trigger: ".steps", start: "top 75%", end: "top 25%", scrub: 0.5,
        onUpdate: function (self) {
          steps.forEach(function (s, i) { s.classList.toggle("on", self.progress >= i / (steps.length - 1) - 0.02); });
        }
      }
    });
  });
  mm.add("(max-width: 899px)", function () {
    G.fromTo(".steps-line span", { scaleY: 0, scaleX: 1 }, {
      scaleY: 1, ease: "none",
      scrollTrigger: { trigger: ".steps", start: "top 70%", end: "bottom 70%", scrub: 0.5 }
    });
    var made = steps.map(function (s) {
      return ST.create({ trigger: s, start: "top 70%", onEnter: function () { s.classList.add("on"); }, onLeaveBack: function () { s.classList.remove("on"); } });
    });
    return function () { made.forEach(function (t) { t.kill(); }); };
  });
  steps.forEach(function (s, i) {
    G.fromTo(s, { opacity: 0, y: 50 * D }, { opacity: 1, y: 0, duration: 1, ease: "expo.out", delay: i * 0.06,
      scrollTrigger: { trigger: s, start: "top 88%", once: true } });
  });

  /* ------------------------------------------------------------------
     4. What you get: counters, Road Map fan, checkmarks
     ------------------------------------------------------------------ */
  $$("[data-count]").forEach(function (el) {
    var end = +el.getAttribute("data-count"), o = { v: 0 };
    el.textContent = "0";
    G.to(o, { v: end, duration: 1.5, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true },
      onUpdate: function () { el.textContent = Math.round(o.v); } });
  });

  if (R) {
    G.set(".rm-p3", { rotation: -13, xPercent: -14 });
    G.set(".rm-p2", { rotation: -6, xPercent: -6 });
    G.set(".rm-cover", { rotation: 4 });
  } else {
    G.timeline({ scrollTrigger: { trigger: ".rm-stack", start: "top 88%", end: "center 45%", scrub: 0.7 } })
      .fromTo(".rm-p3", { rotation: 0, xPercent: 0 }, { rotation: -13, xPercent: -14, ease: "none" }, 0)
      .fromTo(".rm-p2", { rotation: 0, xPercent: 0 }, { rotation: -6, xPercent: -6, ease: "none" }, 0)
      .fromTo(".rm-cover", { rotation: -5, y: 50 }, { rotation: 4, y: 0, ease: "none" }, 0)
      .fromTo(".rm-path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none" }, 0.1)
      .fromTo(".rm-dots circle", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, stagger: 0.06, ease: "back.out(3)" }, 0.2);
  }

  $$(".get-item").forEach(function (li) {
    var tl = G.timeline({ scrollTrigger: { trigger: li, start: "top 88%", once: true } });
    tl.fromTo(li, { opacity: 0, x: 40 * D }, { opacity: 1, x: 0, duration: 0.8, ease: "expo.out" })
      .fromTo($(".ck", li), { scale: R ? 1 : 0.5, rotation: -30 * D }, { scale: 1, rotation: 0, duration: 0.7, ease: "back.out(2.5)" }, 0.05)
      .fromTo($(".ck-circle", li), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, ease: "power2.out" }, 0.08)
      .fromTo($(".ck-path", li), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, 0.42);
  });

  /* ------------------------------------------------------------------
     7. Final CTA
     ------------------------------------------------------------------ */
  if (!R) {
    G.fromTo(".buy-outline", { xPercent: 0 }, { xPercent: -30, ease: "none",
      scrollTrigger: { trigger: ".buy", start: "top bottom", end: "bottom top", scrub: true } });
  }
  G.fromTo(".buy-glow", { scale: R ? 1 : 0.6, opacity: 0 }, { scale: 1, opacity: 1, ease: "none",
    scrollTrigger: { trigger: ".buy", start: "top 85%", end: "center center", scrub: true } });
  G.fromTo(".price-num", { scale: R ? 1 : 0.4, opacity: 0, rotation: -8 * D }, { scale: 1, opacity: 1, rotation: 0, duration: 1.1, ease: "back.out(2)",
    scrollTrigger: { trigger: ".price", start: "top 88%", once: true } });

  /* ------------------------------------------------------------------
     Hover: magnetic buttons + tilting cards (mouse only)
     ------------------------------------------------------------------ */
  if (finePointer && !R) {
    $$("[data-magnetic]").forEach(function (btn) {
      var xTo = G.quickTo(btn, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
      var yTo = G.quickTo(btn, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      btn.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
    });
    $$("[data-tilt]").forEach(function (card) {
      G.set(card, { transformPerspective: 900 });
      var rx = G.quickTo(card, "rotationX", { duration: 0.5, ease: "power3" });
      var ry = G.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 12); rx(-py * 12);
        card.style.setProperty("--mx", ((px + 0.5) * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((py + 0.5) * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", function () { rx(0); ry(0); });
    });
  }

  /* ------------------------------------------------------------------
     1. The phone: a sentence types itself, then becomes a video
     ------------------------------------------------------------------ */
  var screen = $(".phone-screen"), chat = $("#chat"), typed = $("#typed"), ph = $("#ph"), send = $("#send");
  var player = $("#player"), stage = $("#stage"), pfill = $("#pfill"), ptime = $("#ptime");
  var PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var PROMPTS = [
    { text: "Make a 15s promo for my coffee shop", build: vidCoffee },
    { text: "Turn my sneaker drop into a TikTok ad", build: vidSneaker },
    { text: "Make a launch video for my fitness app", build: vidFitness }
  ];
  var idx = 0, current = null, phoneVisible = true, pageVisible = !document.hidden;

  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function syncPlayback() { if (!current) return; if (phoneVisible && pageVisible) current.resume(); else current.pause(); }

  function cycle() {
    var p = PROMPTS[idx];
    chat.innerHTML = ""; stage.innerHTML = ""; typed.textContent = "";

    var me = mk("div", "msg me"); me.textContent = p.text;
    var ai = mk("div", "msg ai");
    var rows = ["Planning scenes", "Animating", "Rendering"].map(function (t) {
      var r = mk("div", "row", '<span class="tick"></span><span>' + t + "</span>");
      ai.appendChild(r); return r;
    });
    var bar = mk("div", "ai-bar", "<i></i>"); ai.appendChild(bar);
    var ready = mk("div", "msg ai ready",
      '<div class="thumb"><span class="play">' + PLAY + '</span><span class="tap"></span></div>' +
      '<div class="ready-txt"><b>Your video is ready</b><small>0:15 · 9:16</small></div>');
    chat.appendChild(me); chat.appendChild(ai); chat.appendChild(ready);

    // Where the thumbnail sits (as % of the screen), for the open transition
    var sr = screen.getBoundingClientRect(), tr = $(".thumb", ready).getBoundingClientRect();
    var pct = function (v, total) { return Math.max(0, (v / total) * 100).toFixed(2) + "%"; };
    var clipFrom = "inset(" + pct(tr.top - sr.top, sr.height) + " " + pct(sr.right - tr.right, sr.width) + " " +
      pct(sr.bottom - tr.bottom, sr.height) + " " + pct(tr.left - sr.left, sr.width) + " round 0.7em)";

    var video = p.build(stage);

    G.set([me, ai, ready], { opacity: 0, y: 16, scale: 0.94 });
    G.set(me, { transformOrigin: "100% 100%" });
    G.set([ai, ready], { transformOrigin: "0% 100%" });
    G.set(ph, { opacity: 1 });
    G.set(player, { visibility: "hidden", opacity: 1, clipPath: clipFrom });
    G.set(pfill, { scaleX: 0 });
    ptime.textContent = "0:00";

    var typing = { n: 0 };
    var tl = G.timeline({
      paused: !(phoneVisible && pageVisible),
      onComplete: function () { idx = (idx + 1) % PROMPTS.length; current = cycle(); }
    });
    tl.to(ph, { opacity: 0, duration: 0.2 }, 0.35)
      .to(typing, { n: p.text.length, duration: p.text.length * 0.04, ease: "none",
        onUpdate: function () { typed.textContent = p.text.slice(0, Math.round(typing.n)); } }, 0.4)
      .to(send, { scale: 0.8, duration: 0.12, ease: "power2.in" }, "+=0.3")
      .to(send, { scale: 1, duration: 0.5, ease: "back.out(4)" })
      .call(function () { typed.textContent = ""; }, null, "<")
      .to(ph, { opacity: 1, duration: 0.3 }, "<0.1")
      .to(me, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.6)" }, "<")
      .to(ai, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.6)" }, "+=0.2")
      .addLabel("work");
    tl.to(bar.firstChild, { scaleX: 1, duration: 2.1, ease: "power1.inOut" }, "work");
    rows.forEach(function (r, i) {
      var tick = $(".tick", r);
      tl.to(r, { opacity: 1, duration: 0.2 }, "work+=" + (i * 0.7))
        .call(function () { tick.classList.add("done"); tick.innerHTML = CHECK; }, null, "work+=" + (i * 0.7 + 0.55))
        .fromTo(tick, { scale: 0.4 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, "work+=" + (i * 0.7 + 0.55));
    });
    tl.to(ready, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.7)" }, "work+=2.25")
      .fromTo($(".tap", ready), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.25 }, "+=0.5")
      .to($(".thumb", ready), { scale: 0.92, duration: 0.12, yoyo: true, repeat: 1 }, "<")
      .to($(".tap", ready), { opacity: 0, scale: 1.8, duration: 0.45, ease: "power2.out" })
      .set(player, { visibility: "visible" }, "<")
      .to(player, { clipPath: "inset(0% 0% 0% 0% round 3.8em)", duration: 0.75, ease: "expo.inOut" }, "<")
      .add(video, ">-0.2")
      .fromTo(pfill, { scaleX: 0 }, { scaleX: 1, duration: video.duration(), ease: "none",
        onUpdate: function () { var s = Math.min(15, Math.floor(this.progress() * 15)); ptime.textContent = "0:" + (s < 10 ? "0" : "") + s; } }, "<")
      .to(player, { opacity: 0, duration: 0.45, ease: "power2.in" }, "+=0.35")
      .to([me, ai, ready], { opacity: 0, y: -12, duration: 0.35, stagger: 0.04 }, "<");
    return tl;
  }

  /* --- Mini motion video 1: coffee shop --- */
  function vidCoffee(s) {
    s.innerHTML =
      '<div class="mv-bg mv-bg-a"></div>' +
      '<div class="mv-beat b1"><div class="mv-t"><span class="w">Monday</span></div><div class="mv-t mv-m"><span class="w">mood?</span></div></div>' +
      '<div class="mv-beat b2"><span class="mv-ring"></span><div class="mv-t mv-xl mv-pink">Fixed.</div></div>' +
      '<div class="mv-beat b3">' +
        '<svg class="mv-cup" viewBox="0 0 100 100"><path class="steam" pathLength="1" d="M38 30 C 32 22, 44 16, 38 6"/><path class="steam" pathLength="1" d="M54 30 C 48 22, 60 16, 54 6"/>' +
        '<path class="body" d="M20 38 h52 v26 a22 22 0 0 1 -22 22 h-8 a22 22 0 0 1 -22 -22z"/><path class="handle" d="M72 44 h6 a10 10 0 0 1 0 20 h-7"/></svg>' +
        '<div class="mv-t mv-m">Fresh at <span class="mv-pill">7am</span></div>' +
      "</div>";
    var q = function (x) { return s.querySelector(x); }, qa = function (x) { return s.querySelectorAll(x); };
    var tl = G.timeline();
    G.set([q(".b2"), q(".b3")], { autoAlpha: 0 });
    tl.fromTo(q(".mv-bg"), { scale: 1.25 }, { scale: 1, duration: 4.6, ease: "none" }, 0)
      .from(qa(".b1 .w"), { y: 40, opacity: 0, filter: "blur(8px)", duration: 0.55, stagger: 0.2, ease: "expo.out" }, 0.1)
      .to(q(".b1"), { opacity: 0, y: -30, filter: "blur(6px)", duration: 0.3, ease: "power2.in" }, 1.25)
      .set(q(".b2"), { autoAlpha: 1 }, 1.45)
      .from(q(".b2 .mv-t"), { scale: 0.3, opacity: 0, duration: 0.6, ease: "back.out(2.2)" }, 1.45)
      .fromTo(q(".mv-ring"), { scale: 0.2, opacity: 1 }, { scale: 1.7, opacity: 0, duration: 0.85, ease: "power2.out" }, 1.5)
      .to(q(".b2 .mv-t"), { scale: 4, opacity: 0, duration: 0.45, ease: "power3.in" }, 2.55)
      .set(q(".b3"), { autoAlpha: 1 }, 2.85)
      .from(q(".mv-cup"), { y: 30, scale: 0.6, opacity: 0, duration: 0.6, ease: "back.out(2)" }, 2.85)
      .fromTo(qa(".steam"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, stagger: 0.12 }, 3.15)
      .from(q(".b3 .mv-t"), { y: 24, opacity: 0, duration: 0.5, ease: "expo.out" }, 3.05)
      .from(q(".mv-pill"), { scale: 0, duration: 0.45, ease: "back.out(3)" }, 3.35)
      .to({}, { duration: 0.7 });
    return tl;
  }

  /* --- Mini motion video 2: sneaker drop --- */
  function vidSneaker(s) {
    s.innerHTML =
      '<div class="mv-bg mv-bg-b"></div>' +
      '<div class="mv-beat b1"><div class="mv-t mv-xl"><span class="w">New</span></div><div class="mv-t mv-xl mv-pink"><span class="w">drop.</span></div>' +
        '<svg class="mv-swoosh" viewBox="0 0 200 24"><path pathLength="1" d="M6 16 C 60 4, 140 4, 194 12"/></svg></div>' +
      '<span class="mv-iris"></span>' +
      '<div class="mv-beat b2"><div class="mv-t mv-navy" style="font-size:5em">FRIDAY</div><div class="mv-t mv-m">6pm · online</div></div>' +
      '<span class="mv-iris mv-iris-2"></span>' +
      '<div class="mv-beat b3"><div class="mv-badge">LIMITED</div><div class="mv-t">Link in <span class="mv-pink">bio</span></div><div class="mv-arrow">↓</div></div>';
    var q = function (x) { return s.querySelector(x); }, qa = function (x) { return s.querySelectorAll(x); };
    var tl = G.timeline();
    G.set([q(".b2"), q(".b3")], { autoAlpha: 0 });
    tl.from(qa(".b1 .w"), { x: -80, opacity: 0, duration: 0.6, stagger: 0.16, ease: "expo.out" }, 0.1)
      .fromTo(q(".mv-swoosh path"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" }, 0.55)
      .to(qa(".mv-iris")[0], { scale: 1, duration: 0.65, ease: "expo.in" }, 1.3)
      .set(q(".b2"), { autoAlpha: 1 }, 1.9)
      .from(q(".b2 .mv-t"), { y: 50, opacity: 0, filter: "blur(10px)", duration: 0.55, ease: "expo.out" }, 1.9)
      .from(q(".b2 .mv-m"), { y: 20, opacity: 0, duration: 0.45, ease: "expo.out" }, 2.1)
      .to(q(".mv-iris-2"), { scale: 1, duration: 0.6, ease: "expo.in" }, 2.75)
      .set(q(".b3"), { autoAlpha: 1 }, 3.3)
      .from(q(".mv-badge"), { scale: 0, rotation: -40, duration: 0.55, ease: "back.out(2.5)" }, 3.3)
      .from(q(".b3 .mv-t"), { y: 30, opacity: 0, duration: 0.5, ease: "expo.out" }, 3.4)
      .fromTo(q(".mv-arrow"), { y: -10, opacity: 0 }, { y: 10, opacity: 1, duration: 0.35, ease: "sine.inOut", yoyo: true, repeat: 3 }, 3.55)
      .to({}, { duration: 0.3 });
    return tl;
  }

  /* --- Mini motion video 3: fitness app --- */
  function vidFitness(s) {
    s.innerHTML =
      '<div class="mv-bg mv-bg-c"></div>' +
      '<div class="mv-beat b1"><div style="position:relative"><svg class="mv-ringsvg" viewBox="0 0 120 120"><circle class="trk" cx="60" cy="60" r="50"/>' +
        '<circle class="fill" cx="60" cy="60" r="50" pathLength="1" transform="rotate(-90 60 60)"/></svg>' +
        '<div class="mv-day"><small>DAY</small><b class="cnt">1</b></div></div></div>' +
      '<div class="mv-beat b2"><div class="mv-t">Get</div><div class="mv-swap"><span>stronger</span><span>faster</span><span>fitter</span></div></div>' +
      '<div class="mv-beat b3"><div class="mv-t mv-m">Start <span class="mv-pink">today</span></div><div class="mv-btn">Get the app</div><span class="mv-tap"></span></div>';
    var q = function (x) { return s.querySelector(x); }, qa = function (x) { return s.querySelectorAll(x); };
    var cnt = q(".cnt"), o = { v: 1 }, words = qa(".mv-swap span");
    var tl = G.timeline();
    G.set([q(".b2"), q(".b3")], { autoAlpha: 0 });
    G.set(words, { yPercent: 110 });
    tl.from(q(".b1 > div"), { scale: 0.6, opacity: 0, duration: 0.5, ease: "back.out(2)" }, 0.05)
      .to(q(".mv-ringsvg .fill"), { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }, 0.3)
      .to(o, { v: 30, duration: 1.2, ease: "power2.inOut", onUpdate: function () { cnt.textContent = Math.round(o.v); } }, 0.3)
      .to(q(".b1"), { scale: 0.5, opacity: 0, duration: 0.35, ease: "power3.in" }, 1.75)
      .set(q(".b2"), { autoAlpha: 1 }, 2.05)
      .from(q(".b2 .mv-t"), { y: 30, opacity: 0, duration: 0.45, ease: "expo.out" }, 2.05)
      .from(q(".mv-swap"), { scaleX: 0, duration: 0.45, ease: "expo.out" }, 2.1);
    for (var i = 0; i < words.length; i++) {
      tl.to(words[i], { yPercent: 0, duration: 0.3, ease: "expo.out" }, 2.3 + i * 0.42);
      if (i < words.length - 1) tl.to(words[i], { yPercent: -110, duration: 0.25, ease: "power2.in" }, 2.3 + i * 0.42 + 0.32);
    }
    tl.to(q(".b2"), { opacity: 0, y: -30, duration: 0.3, ease: "power2.in" }, 3.65)
      .set(q(".b3"), { autoAlpha: 1 }, 3.9)
      .from(q(".b3 .mv-t"), { y: 30, opacity: 0, duration: 0.5, ease: "expo.out" }, 3.9)
      .from(q(".mv-btn"), { scale: 0, duration: 0.5, ease: "back.out(2.5)" }, 4.05)
      .fromTo(q(".mv-tap"), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.2 }, 4.55)
      .to(q(".mv-btn"), { scale: 0.92, duration: 0.1, yoyo: true, repeat: 1 }, 4.6)
      .to(q(".mv-tap"), { opacity: 0, scale: 2, duration: 0.45 }, 4.75)
      .to({}, { duration: 0.35 });
    return tl;
  }

  function staticPhone() {
    var chatEl = $("#chat");
    if (!chatEl) return;
    chatEl.innerHTML =
      '<div class="msg me">Make a 15s promo for my coffee shop</div>' +
      '<div class="msg ai ready"><div class="thumb"><span class="play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span></div>' +
      '<div class="ready-txt"><b>Your video is ready</b><small>0:15 · 9:16</small></div></div>';
  }

  // Run the phone only while it is on screen and the tab is visible
  ST.create({ trigger: "#phone", start: "top bottom", end: "bottom top",
    onToggle: function (self) { phoneVisible = self.isActive; syncPlayback(); } });
  document.addEventListener("visibilitychange", function () { pageVisible = !document.hidden; syncPlayback(); });

  G.delayedCall(1.75, function () { current = cycle(); syncPlayback(); });

  // Fonts change line heights: re-measure once they are in
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
})();
