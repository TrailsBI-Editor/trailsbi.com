// Runs before first paint: applies a saved light/dark choice. Without one, the CSS follows the system.
try {
  var t = localStorage.getItem("trailsbi-theme");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) { /* storage blocked: follow the system */ }
