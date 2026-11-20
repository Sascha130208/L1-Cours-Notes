/* Visualisations interactives des pages "Culture mathématique".
   Aucune dépendance. Chaque bloc ne démarre que si son canvas existe. */
(function () {
  "use strict";

  /* ---------- outils communs ---------- */
  function setup(canvas) {
    var ratio = window.devicePixelRatio || 1;
    var w = canvas.getAttribute("width") * 1, h = canvas.getAttribute("height") * 1;
    canvas.width = w * ratio; canvas.height = h * ratio;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
  // repère : xmin..xmax, ymin..ymax -> pixels
  function frame(S, xmin, xmax, ymin, ymax) {
    return {
      X: function (x) { return (x - xmin) / (xmax - xmin) * S.w; },
      Y: function (y) { return S.h - (y - ymin) / (ymax - ymin) * S.h; },
      ix: function (px) { return xmin + px / S.w * (xmax - xmin); },
      xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax
    };
  }
  function axes(S, F, step) {
    var c = S.ctx; step = step || 1;
    c.clearRect(0, 0, S.w, S.h);
    c.lineWidth = 1; c.strokeStyle = "#e6e8f2";
    for (var x = Math.ceil(F.xmin / step) * step; x <= F.xmax; x += step) { c.beginPath(); c.moveTo(F.X(x), 0); c.lineTo(F.X(x), S.h); c.stroke(); }
    for (var y = Math.ceil(F.ymin / step) * step; y <= F.ymax; y += step) { c.beginPath(); c.moveTo(0, F.Y(y)); c.lineTo(S.w, F.Y(y)); c.stroke(); }
    c.strokeStyle = "#8a90a6"; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, F.Y(0)); c.lineTo(S.w, F.Y(0)); c.stroke();
    c.beginPath(); c.moveTo(F.X(0), 0); c.lineTo(F.X(0), S.h); c.stroke();
  }
  function curve(S, F, f, color, width) {
    var c = S.ctx; c.strokeStyle = color; c.lineWidth = width || 2.5; c.beginPath();
    var first = true;
    for (var px = 0; px <= S.w; px += 1) {
      var x = F.ix(px), y = f(x);
      if (!isFinite(y) || Math.abs(y) > 1e4) { first = true; continue; }
      if (first) { c.moveTo(px, F.Y(y)); first = false; } else c.lineTo(px, F.Y(y));
    }
    c.stroke();
  }
  function dot(S, F, x, y, color, r) {
    var c = S.ctx; c.fillStyle = color; c.beginPath(); c.arc(F.X(x), F.Y(y), r || 5, 0, 7); c.fill();
  }
  function line(S, F, x0, y0, slope, color, dash) {
    var c = S.ctx; c.strokeStyle = color; c.lineWidth = 2; c.setLineDash(dash || []);
    c.beginPath(); c.moveTo(0, F.Y(y0 + slope * (F.xmin - x0))); c.lineTo(S.w, F.Y(y0 + slope * (F.xmax - x0))); c.stroke();
    c.setLineDash([]);
  }
  function fmt(v) { return (Math.abs(v) < 1e-9 ? 0 : v).toFixed(3); }
  function $(id) { return document.getElementById(id); }

  var FUNCS = {
    carre: { f: function (x) { return x * x; }, d: function (x) { return 2 * x; }, nom: "x²" },
    cube: { f: function (x) { return x * x * x - 2 * x; }, d: function (x) { return 3 * x * x - 2; }, nom: "x³ − 2x" },
    sin: { f: Math.sin, d: Math.cos, nom: "sin x" },
    exp: { f: Math.exp, d: Math.exp, nom: "eˣ" },
    abs: { f: Math.abs, d: function (x) { return x > 0 ? 1 : x < 0 ? -1 : NaN; }, nom: "|x|" }
  };

  /* ---------- 1. Sécante -> tangente ---------- */
  function tangente() {
    var cv = $("cv-tan"); if (!cv) return;
    var S = setup(cv), F = frame(S, -3, 3, -2.5, 5);
    var sa = $("tan-a"), sh = $("tan-h"), sf = $("tan-f"), out = $("tan-out");
    function draw() {
      var fn = FUNCS[sf.value], a = +sa.value, h = +sh.value;
      axes(S, F); curve(S, F, fn.f, "#4338ca");
      var fa = fn.f(a), fah = fn.f(a + h), taux = (fah - fa) / h, der = fn.d(a);
      if (isFinite(der)) line(S, F, a, fa, der, "#2ec27e", [6, 5]);
      line(S, F, a, fa, taux, "#e0483f");
      dot(S, F, a, fa, "#1e2230"); dot(S, F, a + h, fah, "#e0483f");
      out.innerHTML = "pente de la sécante (rouge) = [f(a+h) − f(a)] / h = <b>" + fmt(taux) +
        "</b><br>pente de la tangente (verte) = f′(a) = <b>" + (isFinite(der) ? fmt(der) : "n'existe pas") + "</b>";
      $("tan-av").textContent = a.toFixed(2); $("tan-hv").textContent = h.toFixed(3);
    }
    [sa, sh, sf].forEach(function (e) { e.addEventListener("input", draw); });
    draw();
  }

  /* ---------- 2. Zoom : une courbe dérivable vue de près est une droite ---------- */
  function zoom() {
    var cv = $("cv-zoom"); if (!cv) return;
    var S = setup(cv), sz = $("zoom-z"), sf = $("zoom-f");
    function draw() {
      var fn = FUNCS[sf.value], z = Math.pow(10, +sz.value), a = sf.value === "abs" ? 0 : 1;
      var r = 2 / z, ya = fn.f(a);
      var F = frame(S, a - r, a + r, ya - r * 0.6, ya + r * 0.6);
      S.ctx.clearRect(0, 0, S.w, S.h);
      curve(S, F, fn.f, "#4338ca", 3);
      dot(S, F, a, ya, "#e0483f");
      $("zoom-zv").textContent = "×" + (z < 10 ? z.toFixed(1) : Math.round(z));
    }
    [sz, sf].forEach(function (e) { e.addEventListener("input", draw); });
    draw();
  }

  /* ---------- 3. Sommes de Riemann ---------- */
  function riemann() {
    var cv = $("cv-int"); if (!cv) return;
    var S = setup(cv), F = frame(S, -0.3, 2.3, -0.4, 4.6), sn = $("int-n"), out = $("int-out");
    var f = function (x) { return x * x; }, a = 0, b = 2, exact = 8 / 3;
    function draw() {
      var n = +sn.value, dx = (b - a) / n, s = 0, c = S.ctx;
      axes(S, F, 0.5);
      c.fillStyle = "rgba(67,56,202,.18)"; c.strokeStyle = "rgba(67,56,202,.6)"; c.lineWidth = 1;
      for (var i = 0; i < n; i++) {
        var x = a + i * dx, y = f(x + dx / 2); s += y * dx;
        c.fillRect(F.X(x), F.Y(y), F.X(x + dx) - F.X(x), F.Y(0) - F.Y(y));
        c.strokeRect(F.X(x), F.Y(y), F.X(x + dx) - F.X(x), F.Y(0) - F.Y(y));
      }
      curve(S, F, f, "#4338ca");
      out.innerHTML = n + " rectangles : somme des aires = <b>" + s.toFixed(5) + "</b> &nbsp;|&nbsp; aire exacte = 8/3 ≈ <b>" + exact.toFixed(5) + "</b>";
    }
    sn.addEventListener("input", draw); draw();
  }

  /* ---------- 4. Une matrice 2×2 déforme le plan ---------- */
  function matrice() {
    var cv = $("cv-mat"); if (!cv) return;
    var S = setup(cv), F = frame(S, -4, 4, -3, 3), ids = ["ma", "mb", "mc", "md"], out = $("mat-out");
    var PRESETS = {
      id: [1, 0, 0, 1], rot: [0, -1, 1, 0], sym: [1, 0, 0, -1], hom: [2, 0, 0, 2],
      cis: [1, 1, 0, 1], proj: [1, 0, 0, 0], ecr: [2, 0, 0, 0.5]
    };
    function arrow(x, y, color, label) {
      var c = S.ctx, X0 = F.X(0), Y0 = F.Y(0), X = F.X(x), Y = F.Y(y);
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 3;
      c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X, Y); c.stroke();
      var ang = Math.atan2(Y - Y0, X - X0);
      c.beginPath(); c.moveTo(X, Y);
      c.lineTo(X - 11 * Math.cos(ang - 0.4), Y - 11 * Math.sin(ang - 0.4));
      c.lineTo(X - 11 * Math.cos(ang + 0.4), Y - 11 * Math.sin(ang + 0.4)); c.fill();
      c.font = "bold 14px Segoe UI, Arial"; c.fillText(label, X + 6, Y - 6);
    }
    function draw() {
      var m = ids.map(function (i) { return +$(i).value || 0; }), a = m[0], b = m[1], cc = m[2], d = m[3];
      var T = function (x, y) { return [a * x + b * y, cc * x + d * y]; }, c = S.ctx;
      axes(S, F);
      // grille transformée
      c.strokeStyle = "rgba(67,56,202,.35)"; c.lineWidth = 1;
      for (var k = -6; k <= 6; k++) {
        var p = T(k, -8), q = T(k, 8); c.beginPath(); c.moveTo(F.X(p[0]), F.Y(p[1])); c.lineTo(F.X(q[0]), F.Y(q[1])); c.stroke();
        p = T(-8, k); q = T(8, k); c.beginPath(); c.moveTo(F.X(p[0]), F.Y(p[1])); c.lineTo(F.X(q[0]), F.Y(q[1])); c.stroke();
      }
      // carré unité et son image
      c.fillStyle = "rgba(245,166,35,.30)"; c.strokeStyle = "#f5a623"; c.lineWidth = 2; c.beginPath();
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (pt, i) { var r = T(pt[0], pt[1]); if (i) c.lineTo(F.X(r[0]), F.Y(r[1])); else c.moveTo(F.X(r[0]), F.Y(r[1])); });
      c.closePath(); c.fill(); c.stroke();
      // petite maison pour voir l'orientation
      c.strokeStyle = "#1e2230"; c.lineWidth = 2; c.beginPath();
      [[1.5, 0.5], [2.5, 0.5], [2.5, 1.5], [2, 2.1], [1.5, 1.5], [1.5, 0.5]].forEach(function (pt, i) { var r = T(pt[0], pt[1]); if (i) c.lineTo(F.X(r[0]), F.Y(r[1])); else c.moveTo(F.X(r[0]), F.Y(r[1])); });
      c.stroke();
      arrow(a, cc, "#e0483f", "f(e₁)"); arrow(b, d, "#2ec27e", "f(e₂)");
      var det = a * d - b * cc;
      out.innerHTML = "déterminant ad − bc = <b>" + fmt(det) + "</b> → l'aire du carré orange est multipliée par <b>" + fmt(Math.abs(det)) + "</b>" +
        (det < 0 ? " et l'orientation est <b>retournée</b> (la maison est vue dans un miroir)" : "") +
        (Math.abs(det) < 1e-9 ? " → le plan est <b>écrasé</b> sur une droite (ou un point) : la matrice n'est <b>pas inversible</b>" : "");
    }
    ids.forEach(function (i) { $(i).addEventListener("input", draw); });
    $("mat-pre").addEventListener("change", function () {
      var v = PRESETS[this.value]; if (!v) return;
      ids.forEach(function (i, k) { $(i).value = v[k]; }); draw();
    });
    draw();
  }

  /* ---------- 5. Approximation de Taylor ---------- */
  function taylor() {
    var cv = $("cv-tay"); if (!cv) return;
    var S = setup(cv), F = frame(S, -7, 7, -2.5, 2.5), sn = $("tay-n"), sf = $("tay-f");
    function fact(k) { var r = 1; for (var i = 2; i <= k; i++) r *= i; return r; }
    function draw() {
      var n = +sn.value, which = sf.value;
      var f = which === "sin" ? Math.sin : which === "cos" ? Math.cos : Math.exp;
      var P = function (x) {
        var s = 0;
        for (var k = 0; k <= n; k++) {
          var c;
          if (which === "exp") c = 1;
          else if (which === "sin") c = k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1);
          else c = k % 2 === 1 ? 0 : (k % 4 === 0 ? 1 : -1);
          s += c * Math.pow(x, k) / fact(k);
        }
        return s;
      };
      axes(S, F); curve(S, F, f, "#4338ca", 3); curve(S, F, P, "#e0483f", 2.2);
      $("tay-nv").textContent = n;
    }
    [sn, sf].forEach(function (e) { e.addEventListener("input", draw); });
    draw();
  }

  /* ---------- 6. Multiplier par un complexe = tourner et agrandir ---------- */
  function complexe() {
    var cv = $("cv-cx"); if (!cv) return;
    var S = setup(cv), F = frame(S, -3.2, 3.2, -2.4, 2.4), sr = $("cx-r"), st = $("cx-t"), out = $("cx-out");
    function draw() {
      var r = +sr.value, t = +st.value * Math.PI / 180, wr = r * Math.cos(t), wi = r * Math.sin(t), c = S.ctx;
      axes(S, F);
      c.strokeStyle = "#cfd3e3"; c.beginPath(); c.arc(F.X(0), F.Y(0), F.X(1) - F.X(0), 0, 7); c.stroke();
      var pts = [[1, 0.2], [1.6, 0.2], [1.6, 0.6], [1.3, 0.9], [1, 0.6], [1, 0.2]];
      function poly(P, col) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); P.forEach(function (p, i) { if (i) c.lineTo(F.X(p[0]), F.Y(p[1])); else c.moveTo(F.X(p[0]), F.Y(p[1])); }); c.stroke(); }
      poly(pts, "#8a90a6");
      poly(pts.map(function (p) { return [wr * p[0] - wi * p[1], wr * p[1] + wi * p[0]]; }), "#e0483f");
      dot(S, F, wr, wi, "#4338ca", 6);
      out.innerHTML = "w = " + r.toFixed(2) + " · e<sup>i·" + (+st.value) + "°</sup> = " + fmt(wr) + " + " + fmt(wi) + " i &nbsp;→ la maison grise est <b>tournée de " + (+st.value) + "°</b> et <b>agrandie ×" + r.toFixed(2) + "</b>";
    }
    [sr, st].forEach(function (e) { e.addEventListener("input", draw); });
    draw();
  }

  /* ---------- 7. Jeu epsilon-delta ---------- */
  function epsilon() {
    var cv = $("cv-eps"); if (!cv) return;
    var S = setup(cv), F = frame(S, -0.2, 0.25, -0.5, 9), se = $("eps-e"), out = $("eps-out");
    // suite u_n = 1/n vue comme points (n, u_n)
    var G = frame(S, 0, 60, -0.15, 1.05);
    function draw() {
      var e = +se.value, c = S.ctx, N = Math.floor(1 / e) + 1;
      c.clearRect(0, 0, S.w, S.h);
      c.fillStyle = "rgba(46,194,126,.15)"; c.fillRect(0, G.Y(e), S.w, G.Y(-e) - G.Y(e));
      c.strokeStyle = "#2ec27e"; c.setLineDash([5, 4]); c.lineWidth = 1.5;
      [e, -e].forEach(function (y) { c.beginPath(); c.moveTo(0, G.Y(y)); c.lineTo(S.w, G.Y(y)); c.stroke(); });
      c.setLineDash([]); c.strokeStyle = "#8a90a6"; c.beginPath(); c.moveTo(0, G.Y(0)); c.lineTo(S.w, G.Y(0)); c.stroke();
      if (N <= 60) { c.strokeStyle = "#e0483f"; c.beginPath(); c.moveTo(G.X(N), 0); c.lineTo(G.X(N), S.h); c.stroke(); }
      for (var n = 1; n <= 60; n++) dot(S, G, n, 1 / n, n >= N ? "#2ec27e" : "#4338ca", 3.5);
      out.innerHTML = "ε = " + e.toFixed(3) + " → je choisis N = " + N + " : à partir du rang N, <b>tous</b> les points (verts) sont dans la bande ]−ε, ε[";
    }
    se.addEventListener("input", draw); draw();
    void F;
  }

  function init() { tangente(); zoom(); riemann(); matrice(); taylor(); complexe(); epsilon(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
