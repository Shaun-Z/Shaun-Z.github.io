// powerNotch showcase page (/powernotch/): interactive notch demo, theme toggle, clock, copy buttons.
// Plain JS, no dependencies. Loaded with `defer`.
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("pn-js");

  var $ = function (sel, ctx) {
    return (ctx || document).querySelector(sel);
  };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };
  var mq = function (q) {
    return window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener: function () {} };
  };
  var onChange = function (m, fn) {
    if (m.addEventListener) m.addEventListener("change", fn);
    else if (m.addListener) m.addListener(fn);
  };

  var reduceMq = mq("(prefers-reduced-motion: reduce)");
  var fineMq = mq("(hover: hover) and (pointer: fine)");
  var phoneMq = mq("(max-width: 767.98px)");
  var darkMq = mq("(prefers-color-scheme: dark)");

  // ---------- Theme (shares the main site's localStorage "theme" key) ----------

  var themeBtn = $(".pn-theme");
  var readStored = function () {
    try {
      return localStorage.getItem("theme");
    } catch (e) {
      return null;
    }
  };
  var applyTheme = function (t) {
    root.setAttribute("data-theme", t);
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
  };
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
    });
  }
  onChange(darkMq, function (e) {
    var s = readStored();
    if (s !== "dark" && s !== "light") applyTheme(e.matches ? "dark" : "light");
  });

  // ---------- Menu bar clock ----------

  var clock = $(".pn-clock");
  if (clock) {
    var dateFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
    var timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
    var tick = function () {
      var now = new Date();
      clock.textContent = dateFmt.format(now).replace(",", "") + "  " + timeFmt.format(now);
    };
    tick();
    setInterval(tick, 30000);
  }

  // ---------- Copy buttons ----------

  $$(".pn-copy").forEach(function (btn) {
    var label = $(".pn-copy-label", btn);
    var timer;
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      var done = function () {
        btn.classList.add("is-copied");
        label.textContent = "Copied";
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove("is-copied");
          label.textContent = "";
        }, 1600);
      };
      var fallback = function () {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          if (document.execCommand("copy")) done();
        } catch (e) {}
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
  });

  // ---------- Notch demo ----------

  var stage = $(".pn-stage");
  var island = $(".pn-island");
  if (!stage || !island) return;

  var notch = $(".pn-notch", island);
  var card = $(".pn-card", island);
  var tabs = $$(".pn-tab", card);
  var panels = $$(".pn-panel", card);
  var dock = $(".pn-dock");
  var dockBtns = $$(".pn-dock-btn[data-target]", dock);
  var rings = $(".pn-notch-rings", notch);

  var view = "closed";
  var lastTab = "home";
  var pinned = false;
  var hoverTimer, leaveTimer, flagTimer, autoTimer;
  var pointerX = null;

  // Timings from power.notch source (ANIMATION_FROM_SOURCE.md A11/A12, A8)
  var HOVER_OPEN_MS = 300;
  var LEAVE_CLOSE_MS = 100;
  var TAB_SWITCH_MS = 420;

  var clearTimers = function () {
    clearTimeout(hoverTimer);
    clearTimeout(leaveTimer);
    clearTimeout(autoTimer);
  };

  var render = function () {
    island.setAttribute("data-view", view);
    stage.classList.toggle("is-open", view !== "closed");
    island.setAttribute("data-tab", lastTab);
    var open = view !== "closed";
    notch.setAttribute("aria-expanded", open ? "true" : "false");
    card.inert = !open;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === lastTab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      p.inert = p.getAttribute("data-panel") !== lastTab;
    });
    dockBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-target") === view ? "true" : "false");
    });
  };

  // While switching between open tabs, panels cross-fade with the tab spring instead of the expand curve.
  var setSwitching = function (on) {
    island.classList.remove("is-switching");
    clearTimeout(flagTimer);
    if (!on) return;
    island.classList.add("is-switching");
    flagTimer = setTimeout(function () {
      island.classList.remove("is-switching");
    }, TAB_SWITCH_MS + 20);
  };

  // Like the app: pointer on the rings at the notch's right opens AI Usage, anywhere else opens Home.
  var tabFromPointer = function (x) {
    if (x === null || x === undefined) return "home";
    return x >= rings.getBoundingClientRect().left - 6 ? "ai" : "home";
  };

  var dismissHint = function () {
    island.classList.add("is-hint-done");
  };

  var open = function (tab, pin) {
    clearTimers();
    setSwitching(view !== "closed" && tab !== view);
    view = tab;
    lastTab = tab;
    pinned = pin;
    render();
  };

  var close = function () {
    clearTimers();
    setSwitching(false);
    // From a tab without album art, the shared art jumps (while invisible) back to the notch.
    if (view === "ai") {
      island.classList.add("is-snap");
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          island.classList.remove("is-snap");
        });
      });
    }
    view = "closed";
    lastTab = "home"; // the app does not remember the last tab by default
    pinned = false;
    render();
  };

  // Hover (fine pointers only)
  var isMouse = function (e) {
    return fineMq.matches && (!e.pointerType || e.pointerType === "mouse");
  };
  var hovering = function () {
    return notch.matches(":hover") || card.matches(":hover");
  };
  var scheduleLeave = function () {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(function () {
      if (!pinned && view !== "closed" && !card.contains(document.activeElement) && !hovering()) close();
    }, LEAVE_CLOSE_MS);
  };

  notch.addEventListener("pointermove", function (e) {
    pointerX = e.clientX;
  });
  notch.addEventListener("pointerenter", function (e) {
    if (!isMouse(e)) return;
    pointerX = e.clientX;
    clearTimeout(leaveTimer);
    if (view !== "closed") return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(function () {
      if (view === "closed" && notch.matches(":hover")) {
        open(tabFromPointer(pointerX), false);
        dismissHint();
      }
    }, HOVER_OPEN_MS);
  });
  card.addEventListener("pointerenter", function (e) {
    if (isMouse(e)) clearTimeout(leaveTimer);
  });
  [notch, card].forEach(function (el) {
    el.addEventListener("pointerleave", function (e) {
      if (!isMouse(e)) return;
      clearTimeout(hoverTimer);
      if (view !== "closed") scheduleLeave();
    });
  });

  // Click / tap / Enter on the notch
  notch.addEventListener("click", function (e) {
    dismissHint();
    // e.detail === 0 for keyboard activation: open Home
    if (view === "closed") open(e.detail ? tabFromPointer(e.clientX) : "home", true);
    else if (!pinned) {
      clearTimers();
      pinned = true;
    } else close();
  });

  // Tabs inside the card
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () {
      open(t.getAttribute("data-tab"), true);
    });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      open(next.getAttribute("data-tab"), true);
      next.focus();
    });
  });

  // Status switcher
  dockBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var target = b.getAttribute("data-target");
      dismissHint();
      if (target === "closed") close();
      else open(target, true);
    });
  });

  // Esc closes, focus returns to the notch
  island.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && view !== "closed") {
      close();
      notch.focus();
    }
  });

  // Pointer down outside notch, card and switcher closes
  // Mouse only: on touch screens a swipe to scroll starts with pointerdown and must not close the card.
  document.addEventListener("pointerdown", function (e) {
    if (view === "closed" || e.pointerType !== "mouse") return;
    var t = e.target;
    if (notch.contains(t) || card.contains(t) || (dock && dock.contains(t))) return;
    close();
  });

  // ---------- Lyrics carousel ----------

  var LINE_MS = 3600;
  var lyrics = [];
  try {
    lyrics = JSON.parse(($("#pn-data") || {}).textContent || "[]") || [];
  } catch (e) {}
  if (!lyrics.length) lyrics = [$(".pn-lyric-line").textContent.trim()];

  var lyricBox = $(".pn-lyric");
  var nowLyric = $(".pn-now-lyric", card);
  var fill = $(".pn-progress-fill", card);
  var track = $(".pn-progress", card);
  var playBtn = $(".pn-play", card);

  var idx = 0;
  // Everyone starts in the playing state, reduced motion included (lines then switch without a fade).
  var playing = true;
  var stageVisible = true;
  var running = false;
  var lineTimer,
    lineStart = 0,
    remaining = LINE_MS;

  var setFill = function (frac, ms) {
    fill.style.transition = "none";
    if (ms === undefined) {
      fill.style.width = frac * 100 + "%";
      return;
    }
    void fill.offsetWidth;
    fill.style.transition = "width " + ms + "ms linear";
    fill.style.width = frac * 100 + "%";
  };
  var currentFrac = function () {
    var w = track.getBoundingClientRect().width;
    return w ? fill.getBoundingClientRect().width / w : 0;
  };

  var showLine = function (animate) {
    var text = lyrics[idx];
    if (reduceMq.matches) animate = false;
    var old = $$(".pn-lyric-line", lyricBox);
    if (!animate) {
      old.forEach(function (o, k) {
        if (k) o.remove();
      });
      old[0].className = "pn-lyric-line";
      old[0].textContent = text;
    } else {
      old.forEach(function (o) {
        if (o.classList.contains("is-out")) return o.remove();
        o.classList.add("is-out");
        setTimeout(function () {
          o.remove();
        }, 300);
      });
      var line = document.createElement("span");
      line.className = "pn-lyric-line is-in";
      line.textContent = text;
      lyricBox.appendChild(line);
      void line.offsetWidth;
      line.classList.remove("is-in");
    }
    nowLyric.classList.add("is-swap");
    setTimeout(
      function () {
        nowLyric.textContent = text;
        nowLyric.classList.remove("is-swap");
      },
      animate ? 150 : 0
    );
  };

  var startLine = function () {
    lineStart = Date.now();
    var target = (idx + 1) / lyrics.length;
    if (reduceMq.matches) {
      // Reduced motion: the bar jumps one step per line instead of growing continuously.
      setFill(target);
    } else {
      setFill(remaining === LINE_MS ? idx / lyrics.length : currentFrac(), undefined);
      setFill(target, remaining);
    }
    lineTimer = setTimeout(function () {
      idx = (idx + 1) % lyrics.length;
      remaining = LINE_MS;
      showLine(true);
      startLine();
    }, remaining);
  };

  var suspend = function () {
    clearTimeout(lineTimer);
    remaining = Math.max(0, remaining - (Date.now() - lineStart));
    if (!reduceMq.matches) setFill(currentFrac());
    running = false;
  };

  var sync = function () {
    var onScreen = stageVisible && !document.hidden;
    // The rim light's flow pauses with the carousel (stage < 25% visible or page hidden).
    island.classList.toggle("is-idle", !onScreen);
    var should = playing && onScreen && lyrics.length > 1;
    if (should && !running) {
      running = true;
      startLine();
    } else if (!should && running) suspend();
  };

  var jump = function (delta) {
    var wasRunning = running;
    if (running) suspend();
    idx = (idx + delta + lyrics.length) % lyrics.length;
    remaining = LINE_MS;
    showLine(true);
    setFill((reduceMq.matches && wasRunning ? idx + 1 : idx) / lyrics.length);
    if (wasRunning) sync();
  };

  // Paused for 3s (the app's waitInterval): the collapsed Island shows the AI usage summary. The clock
  // runs while the card is open too; playing resets it. CSS limits it to Island + collapsed.
  var SUMMARY_MS = 3000;
  var summaryTimer;

  var renderPlay = function () {
    playBtn.setAttribute("data-playing", playing ? "true" : "false");
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    // Paused: white rim instead of the coloured glow, cover shrinks under a veil (6.1, 6.4).
    island.classList.toggle("is-paused", !playing);
    clearTimeout(summaryTimer);
    if (playing) island.classList.toggle("is-summary", false);
    else
      summaryTimer = setTimeout(function () {
        island.classList.add("is-summary");
      }, SUMMARY_MS);
  };

  playBtn.addEventListener("click", function () {
    playing = !playing;
    renderPlay();
    sync();
  });
  $(".pn-prev", card).addEventListener("click", function () {
    jump(-1);
  });
  $(".pn-next", card).addEventListener("click", function () {
    jump(1);
  });

  document.addEventListener("visibilitychange", sync);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      function (entries) {
        stageVisible = entries[0].intersectionRatio >= 0.25;
        sync();
      },
      { threshold: [0, 0.25, 0.5] }
    ).observe(stage);
  }
  onChange(reduceMq, function () {
    if (!running) return;
    suspend();
    remaining = LINE_MS;
    sync();
  });

  // ---------- Calendar (visitor's local today, two days either side) ----------

  var monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
  var wdFmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  var today = new Date();
  $(".pn-cal-m", card).textContent = monthFmt.format(today);
  $(".pn-cal-y", card).textContent = String(today.getFullYear());
  $$(".pn-cal-days li", card).forEach(function (li, k) {
    var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + k - 2);
    $(".pn-cal-wd", li).textContent = wdFmt.format(day);
    $(".pn-cal-d", li).textContent = String(day.getDate());
  });

  // ---------- Shared-element slots ----------
  // The flying cover and lyric land on placeholders in the Home panel. Measure them (relative to
  // the panel, whose box does not move while the card grows) so CSS has exact end points.
  var homePanel = $(".pn-panel-home", card);
  var coverSlot = $(".pn-cover", card);
  var measureSlots = function () {
    var p = homePanel.getBoundingClientRect();
    var c = coverSlot.getBoundingClientRect();
    var l = nowLyric.getBoundingClientRect();
    if (!c.width || !l.width) return;
    var set = function (name, v) {
      island.style.setProperty(name, Math.round(v * 10) / 10 + "px");
    };
    set("--pn-cover", c.width);
    set("--pn-cover-x", c.left - p.left);
    set("--pn-cover-y", c.top - p.top);
    set("--pn-lyric-home-x", l.left - p.left);
    set("--pn-lyric-home-y", l.top - p.top);
    set("--pn-lyric-home-w", l.width);
  };
  var measureQueued = false;
  window.addEventListener("resize", function () {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(function () {
      measureQueued = false;
      measureSlots();
    });
  });
  measureSlots();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureSlots);

  // ---------- Outward rim (Notch) ----------
  // One contour for the whole silhouette, like the app's NotchRimShape: ear curve, side, bottom corner.
  // Every rim layer is a strip of it (between two offsets from the edge) cut out with clip-path, so the
  // line is continuous and follows the ears. Redrawn from the measured card and ear sizes whenever they
  // change; ResizeObserver runs after layout and before paint, so rim, ears and fill share each frame.

  var rimSet = $(".pn-rimset-out", island);
  var rimFrame = $(".pn-card-frame", island);
  var rimEar = $(".pn-ear", island);
  var surface = $(".pn-surface-fill", island);
  var RIM_BLEED = 18; // haloBleed

  // Area enclosed by the contour moved outwards by d (inwards if negative), open to the top.
  // s: w, h, e (ear radius), t / b (card's top / bottom corner radius); the card starts at x = x0.
  var rimArea = function (s, x0, d) {
    var n = function (v) {
      return Math.round(v * 100) / 100;
    };
    var l = x0 - d;
    var r = x0 + s.w + d;
    var rb = Math.max(0, s.b + d);
    var y = s.h + d - rb;
    var top = s.e - s.t; // > 0: concave ear; < 0: convex corner, while a switch to Island fades the rim out
    var q = Math.max(0, Math.abs(top) + (top > 0 ? -d : d));
    var k = q * 0.68; // ear handle, NotchShape.contourPath
    var y1 = top > 0 ? d + q : q - d;
    var y0 = top > 0 ? d : -d;
    var left = top > 0 ? "C" + [n(l - q + k), n(y0), n(l), n(y1 - k), n(l), n(y1)] : "A" + [n(q), n(q), 0, 0, 0, n(l), n(y1)];
    var right = top > 0 ? "C" + [n(r), n(y1 - k), n(r + q - k), n(y0), n(r + q), n(y0)] : "A" + [n(q), n(q), 0, 0, 0, n(r - q), n(y0)];
    var xs = top > 0 ? l - q : l + q;
    var xe = top > 0 ? r + q : r - q;
    return (
      "M" +
      [n(xs), -60] +
      "V" +
      n(y0) +
      left +
      "V" +
      n(y) +
      "A" +
      [n(rb), n(rb), 0, 0, 0, n(l + rb), n(s.h + d)] +
      "H" +
      n(r - rb) +
      "A" +
      [n(rb), n(rb), 0, 0, 0, n(r), n(y)] +
      "V" +
      n(y1) +
      right +
      "V-60Z"
    );
  };

  var drawRim = function () {
    var f = getComputedStyle(rimFrame);
    var s = {
      w: parseFloat(f.width),
      h: parseFloat(f.height),
      e: parseFloat(getComputedStyle(rimEar).width) || 0,
      t: parseFloat(f.borderTopLeftRadius) || 0,
      b: parseFloat(f.borderBottomLeftRadius) || 0,
    };
    if (!s.w || !s.h) return;
    var x0 = s.e + RIM_BLEED;
    var p = Math.min(1, Math.max(0, (s.b - 11) / 17)); // 0 collapsed, 1 expanded
    var mix = function (a, b) {
      return a + (b - a) * p;
    };
    var strip = function (from, to) {
      return 'path(evenodd,"' + rimArea(s, x0, to) + rimArea(s, x0, from) + '")';
    };
    var set = function (name, v) {
      rimSet.style.setProperty(name, v);
    };
    // The surface is the same outline at offset 0, as one element: no seam between card and ears
    surface.style.setProperty("--fill-x", s.e + "px");
    surface.style.setProperty("--fill", 'path("' + rimArea(s, s.e, 0) + '")');
    set("--rim-x", x0 + "px");
    set("--rim-out", 'path(evenodd,"M-60-60H' + (s.w + 2 * x0 + 60) + "V" + (s.h + 80) + "H-60Z" + rimArea(s, x0, 0) + '")');
    // Stroke widths and edge offset: NotchShape.swift:916-984, collapsed -> expanded
    set("--rim-1", strip(mix(-4.5, -5.5), mix(4.5, 5.5)));
    set("--rim-2", strip(mix(-2.1, -2.5), mix(2.1, 2.5)));
    set("--rim-3", strip(0, mix(0.85, 0.8)));
    // White rim: 0.75px (1px on 1x screens); its gradient runs corner to corner of the rim's canvas (bleed 6)
    set("--rim-w", strip(0, window.devicePixelRatio > 1 ? mix(0.8, 0.75) : 1));
    set("--rim-a", 90 + (Math.atan((s.h + 6) / (s.w + 2 * s.e + 12)) * 180) / Math.PI + "deg");
  };

  if ("ResizeObserver" in window) {
    var rimObserver = new ResizeObserver(drawRim);
    rimObserver.observe(rimFrame);
    rimObserver.observe(rimEar);
  }
  rimFrame.addEventListener("transitionend", drawRim);

  // ---------- Display settings: Notch / Dynamic Island, Liquid Glass ----------
  // Demo toggles, not visitor preferences: every visit starts at the app's MacBook default
  // (Notch, Liquid Glass on) and nothing is stored. The open view and tab are kept.

  var modeBtns = $$(".pn-mode-btn", dock);
  var glassBtn = $(".pn-glass-btn", dock);
  var mode = "notch";
  var glass = true;
  var morphTimer;

  var renderSettings = function () {
    island.setAttribute("data-mode", mode);
    island.setAttribute("data-glass", glass ? "on" : "off");
    stage.classList.toggle("is-solid", !glass);
    modeBtns.forEach(function (b) {
      var on = b.getAttribute("data-mode") === mode;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    if (glassBtn) glassBtn.setAttribute("aria-checked", glass ? "true" : "false");
  };

  // .is-morph: switch-specific transitions (physical notch fades 200ms; instant under reduced motion).
  // Slots are re-measured once the shapes have settled.
  var morph = function () {
    island.classList.add("is-morph");
    clearTimeout(morphTimer);
    morphTimer = setTimeout(function () {
      island.classList.toggle("is-morph", false);
      measureSlots();
    }, 420);
  };

  var setMode = function (m) {
    if (m === mode) return;
    mode = m;
    morph();
    renderSettings();
    measureSlots();
  };

  modeBtns.forEach(function (b, i) {
    b.addEventListener("click", function () {
      setMode(b.getAttribute("data-mode"));
    });
    b.addEventListener("keydown", function (e) {
      var k = e.key;
      var step = k === "ArrowRight" || k === "ArrowDown" ? 1 : k === "ArrowLeft" || k === "ArrowUp" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      var next = modeBtns[(i + step + modeBtns.length) % modeBtns.length];
      setMode(next.getAttribute("data-mode"));
      next.focus();
    });
  });

  if (glassBtn) {
    glassBtn.addEventListener("click", function () {
      glass = !glass;
      morph();
      renderSettings();
    });
  }

  renderSettings();

  // ---------- Initial state ----------

  showLine(false);
  setFill(0);
  renderPlay();
  render();
  sync();

  // Phones: open Home once after load so the first screen shows what the notch does.
  if (phoneMq.matches) {
    if (reduceMq.matches) {
      island.classList.add("pn-no-anim");
      open("home", true);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          island.classList.remove("pn-no-anim");
        });
      });
    } else {
      autoTimer = setTimeout(function () {
        if (view === "closed") open("home", true);
      }, 600);
    }
  }
})();
