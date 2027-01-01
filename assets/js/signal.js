// "Signal" band under the hero: a grid of square pixels lit by moving waves, like a phone or wifi signal.
// Arcs ripple out from a point near the left edge (a phone ringing) and settle into one steady wave that runs
// to the right edge (the call going through). Pixel size follows brightness, halftone style.
// Pauses off screen and when the tab is hidden; one still frame for prefers-reduced-motion. Decorative only.
(function () {
  var box = document.querySelector('.signal'); if (!box) return;
  var cv = box.querySelector('canvas'), ctx = cv.getContext('2d'); if (!ctx) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GREEN = [52, 199, 89], SOFT = [191, 211, 234];
  var W, H, dpr, cell, cols, rows, running = false, visible = true, last = 0, t0 = performance.now();

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.clientWidth; H = box.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cell = W < 700 ? 6 : 8;
    cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var cx = W * 0.05, cy = H * 0.5;
    var ringGap = W < 700 ? 46 : 64, ringSpeed = W < 700 ? 34 : 46, reach = W * (W < 700 ? 0.7 : 0.5);
    for (var j = 0; j < rows; j++) {
      var y = j * cell + cell / 2, ny = (y / H) * 2 - 1;               // -1..1
      var edge = 1 - Math.pow(Math.abs(ny), 4);                         // fade top and bottom
      for (var i = 0; i < cols; i++) {
        var x = i * cell + cell / 2, nx = x / W;
        // 1. arcs leaving the source, like wifi bars: ")))" moving right, fading with distance
        var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy);
        var phase = ((r - t * ringSpeed) % ringGap + ringGap) % ringGap;
        var fall = Math.max(0, 1 - r / reach);
        var ring = dx > -cell ? Math.exp(-Math.pow((phase - ringGap / 2) / 5.5, 2)) * fall * fall : 0;
        // 2. the arcs settle into one steady wave that carries on to the right edge
        var grow = Math.min(1, Math.max(0, (nx - 0.22) / 0.35));
        var amp = 0.18 + 0.22 * grow;
        var wave = Math.sin(nx * 14 - t * 1.6) * amp + Math.sin(nx * 4.3 + t * 0.5) * 0.08;
        var main = Math.exp(-Math.pow((ny - wave) / 0.085, 2)) * (0.25 + 0.75 * grow);
        // 3. a faint echo under it, soft blue
        var echo = Math.exp(-Math.pow((ny + wave * 0.7) / 0.07, 2)) * 0.42 * grow;
        var v = Math.min(1, (ring * 0.95 + main + echo) * edge);
        if (v < 0.08) {                                                 // faint pixel field behind everything
          ctx.fillStyle = 'rgba(191,211,234,' + (0.05 * edge).toFixed(3) + ')';
          ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          continue;
        }
        var s = Math.max(1, Math.round(cell * (0.2 + v * 0.66)));      // halftone: brighter = bigger pixel
        var c = v > 0.5 ? GREEN : SOFT, a = v > 0.5 ? 0.3 + v * 0.6 : v * 0.5;
        ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')';
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    // the source: a small green square that pulses with the rings
    var p = 0.55 + 0.45 * Math.cos((t * ringSpeed / ringGap) * Math.PI * 2), q = cell * 1.5;
    ctx.fillStyle = 'rgba(52,199,89,' + (0.6 + 0.4 * p).toFixed(3) + ')';
    ctx.fillRect(Math.round(cx - q / 2), Math.round(cy - q / 2), Math.round(q), Math.round(q));
  }

  function frame(now) {
    if (!running) return;
    if (now - last > 33) { last = now; draw((now - t0) / 1000); }   // about 30 fps is plenty
    requestAnimationFrame(frame);
  }
  var ready = false;   // motion waits until the page has loaded, so it doesn't slow the first paint
  function start() { if (!ready || running || still || !visible || document.hidden) return; running = true; requestAnimationFrame(frame); }
  function stop() { running = false; }

  size(); draw(2.4);
  if (still) return;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(box);
  }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); draw((performance.now() - t0) / 1000); }, 120); });
  function go() { setTimeout(function () { ready = true; start(); }, 1500); }
  document.readyState === 'complete' ? go() : window.addEventListener('load', go);
})();
