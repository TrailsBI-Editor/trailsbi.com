// Theme switch, copy buttons and the pip/uv switch. Works when storage or the clipboard is blocked.
(function () {
  var root = document.documentElement;

  function store(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* not remembered */ } }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  // Theme
  var themeBtn = document.getElementById("themeBtn");
  function isDark() {
    if (root.dataset.theme) return root.dataset.theme === "dark";
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function label() {
    var l = isDark() ? "Switch to light mode" : "Switch to dark mode";
    themeBtn.setAttribute("aria-label", l);
    themeBtn.title = l;
  }
  if (themeBtn) {
    label();
    themeBtn.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.dataset.theme = next;
      store("trailsbi-theme", next);
      label();
    });
  }

  // Installer: every command with data-pip / data-uv follows the switch.
  function useInstaller(pm) {
    document.querySelectorAll("code[data-pip]").forEach(function (c) {
      var v = c.getAttribute("data-" + pm);
      if (v) c.textContent = v;
    });
    document.querySelectorAll("[data-pm]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-pm") === pm));
    });
  }
  if (read("trailsbi-installer") === "uv") useInstaller("uv");

  // Lineage trees: draw a line for each [from, to] in data-edges, between the chips marked data-node.
  // Lines run like an org chart: they drop from the parent, bend, run across, and drop into the child.
  // The first drop is up to 8px, but always leaves 7px of straight line above the arrowhead.
  // Chips side by side get a straight line between them.
  var NS = "http://www.w3.org/2000/svg";
  function drawTree(tree) {
    var edges;
    try { edges = JSON.parse(tree.getAttribute("data-edges")); } catch (e) { return; }
    var svg = tree.querySelector("svg.links");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "links");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      tree.insertBefore(svg, tree.firstChild);
    }
    var box = tree.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("width", box.width);
    svg.setAttribute("height", box.height);
    function rect(id) {
      var el = tree.querySelector('[data-node="' + id + '"]');
      if (!el) return null;
      var r = el.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cx: Math.round(r.left - box.left + r.width / 2), cy: r.top - box.top + r.height / 2 };
    }
    function n(v) { return Math.round(v * 10) / 10; }
    var paths = "";
    edges.forEach(function (e) {
      var a = rect(e[0]), b = rect(e[1]), d;
      if (!a || !b) return;
      if (Math.abs(a.cy - b.cy) < 4) {
        var x1 = a.cx < b.cx ? a.r : a.l, x2 = a.cx < b.cx ? b.l - 2 : b.r + 2;
        d = "M" + n(x1) + " " + n(a.cy) + "H" + n(x2);
      } else {
        var y1 = a.b, y2 = b.t - 2, dx = b.cx - a.cx, r = Math.min(5, Math.abs(dx) / 2, (y2 - y1) / 3), drop = Math.max(1, Math.min(8, y2 - y1 - 2 * r - 7)), ym = y1 + r + drop, s = dx > 0 ? 1 : -1;
        if (Math.abs(dx) < 1) d = "M" + a.cx + " " + n(y1) + "V" + n(y2);
        else d = "M" + a.cx + " " + n(y1) + "V" + n(ym - r) + "Q" + a.cx + " " + n(ym) + " " + n(a.cx + s * r) + " " + n(ym) +
          "H" + n(b.cx - s * r) + "Q" + b.cx + " " + n(ym) + " " + b.cx + " " + n(ym + r) + "V" + n(y2);
      }
      paths += '<path class="link" marker-end="url(#tree-arrow)" d="' + d + '"/>';
    });
    svg.innerHTML = '<defs><marker id="tree-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs>' + paths;
  }
  var trees = document.querySelectorAll("[data-edges]");
  function drawTrees() { trees.forEach(drawTree); }
  if (trees.length) {
    drawTrees();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawTrees);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(drawTrees);
      trees.forEach(function (t) { ro.observe(t); });
    } else {
      window.addEventListener("resize", drawTrees);
    }
  }

  document.addEventListener("click", function (e) {
    // Demo video: nothing loads from YouTube until someone presses play; then the
    // privacy-enhanced player replaces the image in the same 16:9 box.
    var play = e.target.closest && e.target.closest("a[data-video]");
    if (play) {
      e.preventDefault();
      var shot = play.closest(".shot");
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(play.getAttribute("data-video")) + "?autoplay=1&rel=0";
      frame.title = "TrailsBI demo video";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      play.replaceWith(frame);
      if (shot) shot.classList.add("playing");
      frame.focus();
      return;
    }
    var pmBtn = e.target.closest && e.target.closest("[data-pm]");
    if (pmBtn) {
      var pm = pmBtn.getAttribute("data-pm");
      useInstaller(pm);
      store("trailsbi-installer", pm);
      return;
    }
    var cp = e.target.closest && e.target.closest("[data-copy]");
    if (!cp) return;
    var el = document.getElementById(cp.getAttribute("data-copy"));
    if (!el) return;
    var text = el.textContent.trim();
    function select() {
      var r = document.createRange();
      r.selectNodeContents(el);
      var s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    function copied() {
      cp.textContent = "Copied";
      setTimeout(function () { cp.textContent = "Copy"; }, 1500);
    }
    try {
      navigator.clipboard.writeText(text).then(copied, select);
    } catch (x) {
      select();
    }
  });
})();

// Home features tour: on laptops the panel stays on screen while the section scrolls past, one
// screen per view. The view whose step is on screen is highlighted on the left and its screenshot
// shown on the right. Clicking a view, or tabbing to its link, scrolls to its step.
(function () {
  var tour = document.querySelector(".tour");
  if (!tour || !window.matchMedia) return;
  var items = [].slice.call(tour.querySelectorAll(".tour-list > li"));
  var shots = [].slice.call(tour.querySelectorAll(".tour-view > .tour-pic"));
  var wide = matchMedia("(min-width: 1024px) and (min-height: 640px)");
  var cur = 0, queued = false;
  function show(i) {
    if (i === cur) return;
    cur = i;
    items.forEach(function (li, k) {
      li.classList.toggle("on", k === i);
      if (k === i) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current");
    });
    shots.forEach(function (pic, k) {
      pic.classList.toggle("on", k === i);
      if (k === i) pic.removeAttribute("aria-hidden"); else pic.setAttribute("aria-hidden", "true");
    });
  }
  function update() {
    queued = false;
    if (!wide.matches) return;
    var top = tour.getBoundingClientRect().top;
    show(Math.max(0, Math.min(items.length - 1, Math.floor((innerHeight / 2 - top) / innerHeight))));
  }
  function go(i) {
    if (!wide.matches) return;
    scrollTo({ top: scrollY + tour.getBoundingClientRect().top + i * innerHeight });
  }
  items.forEach(function (li, k) {
    li.addEventListener("click", function (e) { if (!e.target.closest("a")) go(k); });
    li.addEventListener("focusin", function () { if (k !== cur) go(k); });
  });
  addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  tour.classList.add("live");
  update();
})();
