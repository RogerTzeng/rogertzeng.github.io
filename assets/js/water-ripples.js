// Subtle Japanese Karesansui / flowing water-line background canvas
// Zero dependencies, theme-aware, pointer-reactive, honors prefers-reduced-motion.
(function () {
  var canvas = document.getElementById("water-ripples-bg");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var width = 0;
  var height = 0;
  var dpr = 1;
  var rafId = null;
  var time = 0;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Smoothed pointer state for viscous water-like parting
  var pointer = {
    tx: -9999,
    ty: -9999,
    x: -9999,
    y: -9999,
    active: false,
    energy: 0,
  };

  // Gentle scroll offset so lines subtly drift with the page
  var scrollY = window.scrollY || 0;
  var smoothScrollY = scrollY;

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion) {
      renderFrame(0);
    }
  }

  // Smooth organic multi-harmonic wave (resembles Perlin/cosine flow lines)
  function waveOffset(x, rowIndex, t) {
    var phase = rowIndex * 0.42;
    var w1 = Math.sin(x * 0.0028 + t * 0.45 + phase) * 7.5;
    var w2 = Math.cos(x * 0.0062 - t * 0.28 + phase * 1.35) * 3.8;
    var w3 = Math.sin(x * 0.0115 + t * 0.18 + rowIndex * 0.85) * 1.6;
    return w1 + w2 + w3;
  }

  function renderFrame(t) {
    ctx.clearRect(0, 0, width, height);

    var dark = isDarkTheme();
    var lineSpacing = width < 640 ? 34 : 30;
    var stepX = width < 640 ? 22 : 18;
    var rows = Math.ceil(height / lineSpacing) + 3;
    var scrollShift = (smoothScrollY * 0.14) % lineSpacing;

    // Smooth pointer interpolation
    if (pointer.active) {
      pointer.x += (pointer.tx - pointer.x) * 0.09;
      pointer.y += (pointer.ty - pointer.y) * 0.09;
      pointer.energy += (1 - pointer.energy) * 0.06;
    } else {
      pointer.energy *= 0.94;
    }

    var influenceRadius = 210;
    var influenceSq = influenceRadius * influenceRadius;

    ctx.lineCap = "round";

    for (var r = -1; r < rows; r++) {
      var baseY = r * lineSpacing - scrollShift;
      // Subtle opacity rhythm across lines for paper-ink depth
      var bandWave = 0.5 + 0.5 * Math.sin(r * 0.55 + t * 0.2);
      var alpha = dark ? 0.035 + bandWave * 0.038 : 0.045 + bandWave * 0.045;

      ctx.strokeStyle = dark
        ? "rgba(222, 216, 202, " + alpha.toFixed(4) + ")"
        : "rgba(128, 122, 110, " + alpha.toFixed(4) + ")";
      ctx.lineWidth = r % 3 === 0 ? 1.15 : 0.85;

      ctx.beginPath();
      for (var x = -stepX; x <= width + stepX; x += stepX) {
        var y = baseY + waveOffset(x, r, t);

        // Gentle water-parting displacement near cursor
        if (pointer.energy > 0.005) {
          var dx = x - pointer.x;
          var dy = y - pointer.y;
          var distSq = dx * dx + dy * dy;

          if (distSq < influenceSq) {
            var dist = Math.sqrt(distSq);
            var norm = 1 - dist / influenceRadius;
            var falloff = norm * norm * (3 - 2 * norm); // smoothstep
            var ripple = Math.sin(dist * 0.045 - t * 2.4) * 5.5;
            var pushDir = dy >= 0 ? 1 : -1;
            var part = pushDir * falloff * 14;
            y += (part + ripple * falloff) * pointer.energy;
          }
        }

        if (x === -stepX) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  }

  function loop() {
    if (document.hidden) {
      rafId = null;
      return;
    }
    time += 0.012;
    smoothScrollY += (scrollY - smoothScrollY) * 0.08;
    renderFrame(time);
    rafId = window.requestAnimationFrame(loop);
  }

  function start() {
    if (reducedMotion) {
      renderFrame(0);
      return;
    }
    if (!rafId) {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  // Event listeners
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "scroll",
    function () {
      scrollY = window.scrollY || 0;
    },
    { passive: true }
  );

  window.addEventListener(
    "mousemove",
    function (e) {
      if (!pointer.active) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
    },
    { passive: true }
  );

  document.addEventListener("mouseleave", function () {
    pointer.active = false;
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      start();
    }
  });

  // Immediately re-render when theme toggles
  if (typeof MutationObserver !== "undefined") {
    var observer = new MutationObserver(function () {
      if (reducedMotion) {
        renderFrame(0);
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }

  resize();
  start();
})();
