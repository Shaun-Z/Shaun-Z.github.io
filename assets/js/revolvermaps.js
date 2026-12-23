// RevolverMaps visitor globe, loaded only when its mount point comes near the viewport.
// Until then nothing is requested from the vendor (embed.js reports the visit as soon as it runs).
// Everything page-specific lives on the mount point:
//   data-rm2-globe            marks it (not .rm2-globe[data-site]: embed.js scans the page for that)
//   data-rm2-after            optional selector; the mount point is moved right after that element
//   data-embed-src            embed.js URL
//   data-rm2-site / -size / -color   passed to embed.js as data-site / -size / -color
//   data-rm2-theme-light / -dark      widget theme for the site's light / dark theme (data-theme on <html>);
//                                     data-rm2-theme is the fallback. A theme change only swaps the iframe's
//                                     theme parameter: embed.js is not run again, so the visit is not counted twice.
// No load, a blocked script or no iframe within the time limit: the mount point is removed, nothing is left.
(function () {
  "use strict";

  var TIMEOUT = 15000;
  var FADE_MS = 300;

  var reduceMotion = function () {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  // Touch screens: the globe's canvas takes vertical swipes (touch-action: none), so the page would
  // stop scrolling under the finger. Look only, no dragging.
  var coarsePointer = function () {
    return window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  };

  var THEME_DEBOUNCE = 150;

  var wantedTheme = function (mount) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    return mount.getAttribute(dark ? "data-rm2-theme-dark" : "data-rm2-theme-light") || mount.getAttribute("data-rm2-theme");
  };

  // Points the iframe at the wanted theme; returns true if that starts a new navigation.
  var retheme = function (iframe, theme) {
    if (!theme) return false;
    var url = new URL(iframe.src, location.href);
    if (url.searchParams.get("theme") === theme) return false;
    url.searchParams.set("theme", theme);
    iframe.src = url.toString();
    return true;
  };

  var setup = function (mount) {
    var after = mount.getAttribute("data-rm2-after");
    var anchor = after && document.querySelector(after);
    if (anchor) anchor.insertAdjacentElement("afterend", mount);

    // Sentinel: 1px high, nothing visible, so IntersectionObserver has something to see. It also clips the
    // invisible widget while it loads, so the page does not grow and then shrink back if it fails.
    mount.style.cssText = "position: relative; height: 1px; overflow: hidden;";

    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      load(mount);
    };

    if (!("IntersectionObserver" in window)) {
      start();
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            io.disconnect();
            start();
            return;
          }
        }
      },
      { rootMargin: "0px 0px 200px 0px" }
    );
    io.observe(mount);
  };

  var load = function (mount) {
    // While loading, the widget sits out of the layout and invisible at the mount point.
    var box = document.createElement("div");
    box.style.cssText =
      "position: absolute; top: 0; left: 0; right: 0; display: flex; justify-content: center; align-items: flex-start; visibility: hidden; opacity: 0;";
    mount.appendChild(box);

    var done = false;
    var timer;
    var observer;
    var themeTimer;
    var frame;
    var script;

    // The site's light/dark switch (also when following the system setting) rewrites data-theme on <html>.
    var onTheme = function () {
      clearTimeout(themeTimer);
      // Before embed.js has run, it will read the script's attribute.
      if (!frame) {
        var t = wantedTheme(mount);
        if (t) script.setAttribute("data-theme", t);
        return;
      }
      // Quick back-and-forth switches settle first, so they cost at most one reload.
      themeTimer = setTimeout(function () {
        retheme(frame, wantedTheme(mount));
      }, THEME_DEBOUNCE);
    };
    var themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    var fail = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(themeTimer);
      if (observer) observer.disconnect();
      themeObserver.disconnect();
      mount.remove();
    };

    var show = function () {
      if (done) return;
      // The theme changed while the first page loaded: stay hidden and load the right one first.
      if (retheme(frame, wantedTheme(mount))) return;
      done = true;
      clearTimeout(timer);
      if (observer) observer.disconnect();
      mount.style.cssText = "margin: 2rem 0 1rem;"; // 1rem: clear of the footer when it wraps to three lines (360px)
      box.style.position = "static";
      box.style.visibility = "visible";
      if (reduceMotion()) {
        box.style.opacity = "1";
        return;
      }
      box.style.transition = "opacity " + FADE_MS + "ms ease-out";
      // Next frame, so the change from 0 is animated.
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          box.style.opacity = "1";
        });
      });
    };

    var watch = function (iframe) {
      if (frame) return;
      frame = iframe;
      // Already near the viewport: do not let the browser's own lazy loading hold it back.
      if (iframe.getAttribute("loading") === "lazy") iframe.setAttribute("loading", "eager");
      if (coarsePointer()) iframe.style.pointerEvents = "none";
      // The site's dark theme sets color-scheme: dark; widget.php declares none (light). When the two differ the
      // browser paints an opaque canvas behind the frame: a white square on the dark page. Match the widget.
      iframe.style.colorScheme = "normal";
      // Soften the square ends of the widget's counter bar; the glow and the credit stay clear of the corners.
      iframe.style.borderRadius = "6px";
      iframe.addEventListener("load", show);
    };

    observer = new MutationObserver(function () {
      var frames = box.getElementsByTagName("iframe");
      for (var i = 0; i < frames.length; i++) watch(frames[i]);
    });
    observer.observe(box, { childList: true, subtree: true });

    script = document.createElement("script");
    script.src = mount.getAttribute("data-embed-src");
    script.async = true;
    ["site", "size", "color"].forEach(function (k) {
      var v = mount.getAttribute("data-rm2-" + k);
      if (v) script.setAttribute("data-" + k, v);
    });
    var theme = wantedTheme(mount);
    if (theme) script.setAttribute("data-theme", theme);
    script.addEventListener("error", fail);
    timer = setTimeout(fail, TIMEOUT);
    box.appendChild(script);
  };

  var init = function () {
    var mounts = document.querySelectorAll("[data-rm2-globe]");
    for (var i = 0; i < mounts.length; i++) setup(mounts[i]);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
