(() => {
  "use strict";

  const canvas = document.querySelector("[data-signal-field]");
  const toggle = document.querySelector("[data-signal-toggle]");
  const context = canvas?.getContext("2d");
  if (!context || !toggle) return;

  const squareField = document.querySelector("[data-square-field]");
  const decorations = squareField
    ? [...document.querySelectorAll(".page-square,.portrait-square,.portrait-marker")]
    : [];
  const traces = [
    [[-.06, .19], [.14, .19], [.22, .28], [.47, .28], [.56, .18], [.72, .18], [.79, .09], [1.04, .09]],
    [[-.04, .48], [.13, .48], [.24, .36], [.43, .36], [.5, .43], [.66, .43], [.82, .26], [1.04, .26]],
    [[-.02, .62], [.2, .62], [.27, .55], [.41, .55], [.5, .63], [.71, .63], [.88, .45], [1.05, .45]],
    [[-.03, .82], [.13, .82], [.28, .67], [.52, .67], [.64, .78], [.83, .78], [1.03, .57]],
    [[.13, 1.02], [.29, .85], [.47, .85], [.54, .92], [.74, .92], [.89, .76], [1.03, .76]],
    [[.27, -.02], [.42, .14], [.5, .14], [.62, .28], [.75, .28], [.88, .15], [1.03, .15]],
    [[.51, -.03], [.63, .1], [.78, .1], [.85, .18], [.97, .18], [1.04, .25]],
    [[.38, 1.02], [.53, .85], [.68, .85], [.73, .8], [.89, .8], [1.04, .94]],
    [[.37, .42], [.45, .42], [.55, .53], [.69, .53], [.83, .37], [1.03, .37]],
    [[.46, .71], [.59, .71], [.67, .63], [.81, .63], [.92, .51], [1.04, .51]],
  ];
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "portfolio-background-motion";
  const theme = getComputedStyle(document.documentElement);
  const pulseColors = ["--accent-text", "--ink", "--model-blue"]
    .map((property) => theme.getPropertyValue(property).trim());
  const squareColors = ["#41434a", "#4c4e55", "#575960", "#65676e"];
  let userSetting = null;
  let changing = false;
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let width = 0;
  let height = 0;
  let routes = [];
  let wireColor;
  let sideSquares = [];
  let canvasLeft = 0;
  let canvasTop = 0;
  let cursor = null;
  let pointerChanged = false;

  try {
    userSetting = localStorage.getItem(storageKey);
  } catch {
    // The current page remains controllable when storage is disabled.
  }

  function pointAt(route, distance) {
    const segment = route.segments.find(({ end }) => distance <= end) || route.segments.at(-1);
    const fraction = Math.max(0, Math.min(1, (distance - segment.start) / segment.size));
    return {
      x: segment.from.x + (segment.to.x - segment.from.x) * fraction,
      y: segment.from.y + (segment.to.y - segment.from.y) * fraction,
    };
  }

  function makeSideSquares() {
    const dense = squareField.dataset.squareField === "dense";
    const band = Math.min(176, Math.max(32, width * (dense ? .106 : .085)));
    const pitch = Math.min(23, Math.max(11, width * .016));
    const count = Math.round(band * (height + 32) / pitch ** 2 * (dense ? .8 : .36));
    const squares = [];
    let seed = 137;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (const side of [-1, 1]) {
      for (let index = 0; index < count; index++) {
        const y = random() * (height + 32) - 16;
        const reach = .78 + .16 * Math.sin(y / 113 + side) + .11 * Math.cos(y / 42);
        const edge = 5 + (band - 5) * reach * random() ** 1.36;
        const fade = Math.max(0, 1 - edge / band);
        squares.push({
          x: side < 0 ? edge : width - edge,
          y,
          size: 3.5 + pitch * .44 * random() ** 1.7,
          phase: random() * Math.PI * 2,
          speed: .0004 + random() * .00085,
          angle: (random() - .5) * 1.4,
          color: squareColors[Math.floor(random() * squareColors.length)],
          alpha: (.46 + random() * .4) * (.33 + fade * .67),
        });
      }
    }
    return squares;
  }

  function repel(x, y, radius, strength) {
    if (!cursor) return null;
    const dx = x - cursor.x;
    const dy = y - cursor.y;
    const distance = Math.hypot(dx, dy);
    if (distance < .01 || distance >= radius) return null;
    const force = strength * (1 - distance / radius) ** 2;
    return { x: dx * force / distance, y: dy * force / distance };
  }

  function drawSideSquares() {
    const radius = Math.min(142, Math.max(72, width * .1));
    for (const square of sideSquares) {
      const phase = square.phase + elapsed * square.speed;
      const x = square.x + Math.cos(phase) * 4;
      const y = square.y + Math.sin(phase) * 7;
      const offset = repel(x + canvasLeft, y + canvasTop, radius, 47);
      const half = square.size / 2;
      context.save();
      context.translate(x + (offset?.x ?? 0), y + (offset?.y ?? 0));
      context.rotate(square.angle + Math.sin(phase) * .17);
      context.globalAlpha = square.alpha;
      context.fillStyle = square.color;
      context.fillRect(-half, -half, square.size, square.size);
      context.restore();
    }
  }

  function moveDecorations() {
    const zoom = Number(theme.zoom) || 1;
    // Read each square's drift position before moving its painted face.
    const offsets = decorations.map((square) => {
      if (!cursor) return null;
      const { left, right, top, width: w, height: h } = square.getBoundingClientRect();
      const offset = repel(left + w / 2, top + h / 2, Math.max(85, w + 65), 30);
      if (!offset) return null;
      return {
        x: Math.max(3 - left, Math.min(window.innerWidth - right - 3, offset.x)) / zoom,
        y: offset.y / zoom,
      };
    });
    decorations.forEach((square, index) => {
      const offset = offsets[index];
      if (offset) {
        square.style.setProperty("--square-away-x", `${offset.x.toFixed(2)}px`);
        square.style.setProperty("--square-away-y", `${offset.y.toFixed(2)}px`);
      } else {
        square.style.removeProperty("--square-away-x");
        square.style.removeProperty("--square-away-y");
      }
    });
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    drawSideSquares();
    context.lineWidth = 1;
    for (const [index, route] of routes.entries()) {
      const color = pulseColors[index % pulseColors.length];
      context.beginPath();
      for (const { x, y } of route.points) context.lineTo(x, y);
      context.strokeStyle = wireColor;
      context.stroke();

      context.fillStyle = color;
      context.globalAlpha = .36;
      for (const { x, y } of route.points.slice(1, -1)) context.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);

      const distance = (elapsed * (.027 + index * .0027) + route.length * (.12 + index * .071)) % route.length;
      const head = pointAt(route, distance);
      const start = Math.max(0, distance - 43);
      const tail = pointAt(route, start);
      if (distance - start > 1) {
        const trail = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
        trail.addColorStop(0, "transparent");
        trail.addColorStop(1, color);
        context.beginPath();
        for (let step = 0; step <= 8; step += 1) {
          const { x, y } = pointAt(route, start + (distance - start) * step / 8);
          context.lineTo(x, y);
        }
        context.strokeStyle = trail;
        context.globalAlpha = .76;
        context.stroke();
      }
      context.globalAlpha = 1;
      context.beginPath();
      context.arc(head.x, head.y, 1.65, 0, Math.PI * 2);
      context.fill();
    }
    if (decorations.length) moveDecorations();
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    canvasLeft = bounds.left;
    canvasTop = bounds.top;
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    wireColor = context.createLinearGradient(0, 0, width, 0);
    wireColor.addColorStop(0, "#a4a4a411");
    wireColor.addColorStop(.5, "#a4a4a437");
    wireColor.addColorStop(1, "#a4a4a461");
    routes = traces.map((trace) => {
      const points = trace.map(([x, y]) => ({ x: x * width, y: y * height }));
      let length = 0;
      const segments = points.slice(1).map((to, index) => {
        const from = points[index];
        const size = Math.hypot(to.x - from.x, to.y - from.y);
        const start = length;
        length += size;
        return { from, to, size, start, end: length };
      });
      return { points, length, segments };
    });
    if (squareField) sideSquares = makeSideSquares();
    draw();
  }

  function scheduleFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(step);
  }

  function step(time) {
    frame = 0;
    const delta = time - lastFrame;
    const tick = changing && (!lastFrame || delta >= 33);
    if (tick) {
      elapsed += lastFrame ? Math.min(delta, 75) : 0;
      lastFrame = time;
    }
    if (tick || pointerChanged) {
      pointerChanged = false;
      draw();
    }
    if (changing) scheduleFrame();
  }

  function refreshPointer() {
    pointerChanged = true;
    scheduleFrame();
  }

  function clearPointer() {
    cursor = null;
    refreshPointer();
  }

  function updateMotion() {
    changing = userSetting === null ? !preference.matches : userSetting === "on";
    document.documentElement.toggleAttribute("data-ambient-paused", !changing);
    document.documentElement.toggleAttribute("data-hero-motion-enabled", userSetting === "on");
    toggle.setAttribute("aria-pressed", String(changing));
    toggle.title = changing ? "Pause background animation" : "Play background animation";
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    if (squareField) pointerChanged = true;
    if (changing || pointerChanged) scheduleFrame();
  }

  if (squareField) {
    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      cursor = { x: event.clientX, y: event.clientY };
      refreshPointer();
    }, { passive: true });
    document.addEventListener("pointerout", (event) => {
      if (!event.relatedTarget) clearPointer();
    });
    window.addEventListener("blur", clearPointer);
    window.addEventListener("scroll", () => {
      if (cursor) refreshPointer();
    }, { passive: true });
  }

  toggle.addEventListener("click", () => {
    userSetting = changing ? "off" : "on";
    try {
      localStorage.setItem(storageKey, userSetting);
    } catch {
      // The preference can still be used for the current page.
    }
    updateMotion();
  });
  preference.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  window.addEventListener("resize", resize, { passive: true });
  resize();
  updateMotion();
  toggle.hidden = false;
})();
