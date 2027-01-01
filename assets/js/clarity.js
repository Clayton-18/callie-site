// Microsoft Clarity (heatmaps and session recordings), project "Callie website" 10270hpkgr6.
// Loads after the page has finished loading so it doesn't slow the first paint.
// Skipped for devices set to a European time zone (Callie serves Dallas-Fort Worth; EU/UK rules need consent first).
// Demo form fields carry data-clarity-mask so what people type is never recorded. Not loaded on /welcome/.
(function () {
  try { if (/^Europe\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "")) return; } catch (e) {}
  function load() {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "10270hpkgr6");
  }
  function later() { setTimeout(load, 1500); }
  document.readyState === "complete" ? later() : window.addEventListener("load", later);
})();
