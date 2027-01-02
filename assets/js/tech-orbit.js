(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const portrait = document.querySelector(".liquid-portrait");
  const blob = document.querySelector(".liquid-blob-frame");
  const chip = document.querySelector(".hero-chip");
  const hero = document.getElementById("hero");
  const skills = document.getElementById("skills");
  const cards = Array.from(document.querySelectorAll("#skills .skill-card"));

  if (!portrait || !blob || !hero || !skills || !cards.length || !window.gsap || !window.ScrollTrigger) return;
  if (reduceMotion) return;

  gsap.registerPlugin(ScrollTrigger);
  if (window.Flip) gsap.registerPlugin(Flip);

  const layer = document.createElement("div");
  layer.className = "tech-orbit";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const items = cards.map(function (card, index) {
    const source = card.querySelector(".skill-card-icon");
    const img = source && source.querySelector("img");
    const el = document.createElement("span");
    el.className = "tech-orbit-icon";
    el.dataset.orbitIndex = String(index);
    if (img) {
      const clone = img.cloneNode(true);
      clone.removeAttribute("width");
      clone.removeAttribute("height");
      el.appendChild(clone);
    }
    layer.appendChild(el);
    card.dataset.orbitIndex = String(index);
    const category = card.closest(".skills-category");
    return {
      card: card,
      source: source,
      el: el,
      category: category,
      categoryIndex: 0,
      localIndex: 0,
      settled: false,
      flying: false,
      returning: false,
      flyFrom: null,
      flyAt: 0,
      returnFrom: null,
      returnAt: 0,
      queuedReturn: false,
      flip: null,
      settleId: 0
    };
  });

  const categories = Array.from(document.querySelectorAll("#skills .skills-category"));
  const sectionStartedAt = categories.map(function () { return 0; });
  items.forEach(function (item) {
    item.categoryIndex = Math.max(0, categories.indexOf(item.category));
    const cards = item.category ? Array.from(item.category.querySelectorAll(".skill-card")) : [];
    item.localIndex = Math.max(0, cards.indexOf(item.card));
  });

  let trigger = null;
  let ticking = false;
  let lastProgress = 0;
  let shownProgress = 0;
  let entered = false;
  let cachedHalo = [];
  let haloOffsets = [];
  let cachedSnakeOrigin = null;

  function rememberHalo(positions) {
    const frame = blob.getBoundingClientRect();
    const cx = frame.left + frame.width / 2;
    const cy = frame.top + frame.height / 2;
    cachedHalo = positions;
    haloOffsets = positions.map(function (pos) {
      return { dx: pos.x - cx, dy: pos.y - cy, size: pos.size };
    });
  }

  function haloFromOffsets() {
    if (!haloOffsets.length) return haloLayout();
    const frame = blob.getBoundingClientRect();
    const cx = frame.left + frame.width / 2;
    const cy = frame.top + frame.height / 2;
    const viewW = document.documentElement.clientWidth || window.innerWidth;
    return haloOffsets.map(function (offset) {
      return {
        x: Math.max(4, Math.min(viewW - offset.size - 4, cx + offset.dx)),
        y: cy + offset.dy,
        size: offset.size,
        rotation: 0
      };
    });
  }

  function isCompact() {
    return window.innerWidth < 992;
  }

  function currentScroll() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function liveProgress() {
    const y = currentScroll();
    const skillsTop = y + skills.getBoundingClientRect().top;
    const end = Math.max(1, skillsTop - window.innerHeight * 0.18);
    return clamp01(y / end);
  }

  function portraitOnScreen() {
    const rect = blob.getBoundingClientRect();
    return rect.bottom > 90 && rect.top < window.innerHeight - 40;
  }

  function clamp01(value) {
    return Math.max(0, Math.min(1, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function phase(progress, start, end) {
    if (end <= start) return progress >= end ? 1 : 0;
    return clamp01((progress - start) / (end - start));
  }

  function staggered(progress, index, spread) {
    const delay = (index / Math.max(1, items.length - 1)) * spread;
    return clamp01((progress - delay) / Math.max(0.001, 1 - spread));
  }

  function overlaps(a, b, pad) {
    return !(a.right < b.left - pad || a.left > b.right + pad || a.bottom < b.top - pad || a.top > b.bottom + pad);
  }

  function boxAt(x, y, size) {
    return { left: x, top: y, right: x + size, bottom: y + size };
  }

  function contentRight() {
    const nodes = document.querySelectorAll(
      "#hero .container, #about .container, #skills .container, .main .container, .liquid-blob-frame, .hero-chip, .hero .work-mock, .hero .cmd-panel, #skills .skill-card"
    );
    let right = 0;
    nodes.forEach(function (node) {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      right = Math.max(right, rect.right);
    });
    return right || Math.min(window.innerWidth - 24, 1120);
  }

  function headerControls() {
    return Array.from(document.querySelectorAll(".header-toggle, .theme-toggle")).filter(function (node) {
      const style = getComputedStyle(node);
      return style.display !== "none" && style.visibility !== "hidden";
    });
  }

  function hitsContent(pose) {
    const box = boxAt(pose.x, pose.y, pose.size);
    const nodes = document.querySelectorAll(
      ".hero-text, .hero-chip, .hero .work-mock, .hero .cmd-panel, .hero-actions, #about .container, #skills .container, #experience .container, #portfolio .container, #contact .container"
    );
    return Array.from(nodes).some(function (node) {
      const rect = node.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2 || rect.bottom < 0 || rect.top > window.innerHeight) return false;
      return overlaps(box, rect, 4);
    });
  }

  function hitsHeaderControl(pose) {
    const box = boxAt(pose.x, pose.y, pose.size);
    const controls = headerControls().concat(
      Array.from(document.querySelectorAll(".scroll-top.active, #scroll-top.active, .whatsapp-widget, .whatsapp-launch, .whatsapp-panel"))
    );
    return controls.some(function (control) {
      const style = getComputedStyle(control);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) return false;
      return overlaps(box, control.getBoundingClientRect(), 4);
    });
  }

  function railLayout() {
    const compact = isCompact();
    const cols = 2;
    const edgePad = compact ? 22 : 28;
    const gap = compact ? 5 : 7;
    const preferred = compact ? 16 : 26;
    const viewW = document.documentElement.clientWidth || window.innerWidth;
    const content = contentRight();
    const laneLeft = content + 8;
    const laneRight = viewW - edgePad;
    const laneWidth = Math.max(0, laneRight - laneLeft);
    let size = Math.min(preferred, Math.floor((laneWidth - gap) / cols));
    size = Math.max(compact ? 13 : 16, size);
    const railWidth = cols * size + (cols - 1) * gap;
    let leftX = viewW - railWidth - edgePad;
    if (leftX < laneLeft) {
      size = Math.max(12, Math.floor((Math.max(28, laneRight - laneLeft) - gap) / cols));
      leftX = Math.max(laneLeft, viewW - (cols * size + (cols - 1) * gap) - edgePad);
    }
    const rightX = leftX + size + gap;
    const centerX = leftX + (cols * size + (cols - 1) * gap) / 2;

    let startY = compact ? 18 : 24;
    headerControls().forEach(function (control) {
      const controlRect = control.getBoundingClientRect();
      if (controlRect.width && controlRect.left < rightX + size + 8 && controlRect.right > leftX - 8) {
        startY = Math.max(startY, Math.round(controlRect.bottom + 10));
      }
    });
    const step = size + gap;
    const visibleCount = Math.max(5, Math.min(compact ? 7 : 9, Math.floor((window.innerHeight * 0.4) / step)));
    const leadY = startY + (visibleCount - 1) * step;

    return {
      x: leftX,
      rightX: rightX,
      centerX: centerX,
      size: size,
      gap: gap,
      step: step,
      cols: cols,
      railWidth: cols * size + (cols - 1) * gap,
      startY: startY,
      leadY: leadY,
      visibleCount: visibleCount,
      content: content
    };
  }

  function cubicPoint(t, p0, p1, p2, p3) {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
    };
  }

  function snakeOrigin(rail) {
    if (!portraitOnScreen()) {
      cachedSnakeOrigin = {
        x: rail.centerX,
        y: rail.startY + rail.size / 2
      };
      return cachedSnakeOrigin;
    }
    const frame = blob.getBoundingClientRect();
    const minY = rail.startY + rail.size / 2;
    const visibleTop = Math.max(frame.top, minY);
    const visibleBottom = Math.min(frame.bottom, window.innerHeight - 8);
    const visibleHeight = Math.max(rail.size * 2, visibleBottom - visibleTop);
    const sideY = visibleTop + Math.max(rail.size + 18, visibleHeight * 0.46);
    const sideX = frame.right + 16 + rail.railWidth / 2;
    cachedSnakeOrigin = {
      x: Math.max(frame.right + rail.size + 8, Math.min(rail.centerX - 42, sideX)),
      y: Math.max(minY, Math.min(sideY, Math.max(minY, visibleBottom - rail.size)))
    };
    return cachedSnakeOrigin;
  }

  function snakeCurve(rail) {
    const start = snakeOrigin(rail);
    const bend = isCompact() ? 156 : 188;
    const end = {
      x: rail.centerX,
      y: start.y + bend
    };
    const reach = Math.max(48, end.x - start.x);
    const p1 = {
      x: start.x + reach * 0.62,
      y: start.y + bend * 0.1
    };
    const p2 = {
      x: end.x - 6,
      y: start.y + bend * 0.52
    };
    const samples = [{ x: start.x, y: start.y, d: 0 }];
    let length = 0;
    let prev = start;
    for (let i = 1; i <= 48; i += 1) {
      const point = cubicPoint(i / 48, start, p1, p2, end);
      point.y = Math.max(start.y, point.y);
      length += Math.hypot(point.x - prev.x, point.y - prev.y);
      samples.push({ x: point.x, y: point.y, d: length });
      prev = point;
    }
    const viewW = document.documentElement.clientWidth || window.innerWidth;
    const rightRoom = Math.max(0, viewW - 8 - (rail.rightX + rail.size));
    const leftRoom = Math.max(0, rail.x - (rail.content + 10));
    const room = Math.max(8, Math.min(isCompact() ? 18 : 28, leftRoom, rightRoom + 10));
    return { samples: samples, length: Math.max(1, length), end: end, sway: room };
  }

  function pathPose(curve, dist) {
    const held = Math.max(0, dist);
    if (held >= curve.length) {
      const drop = held - curve.length;
      const sway = Math.sin(drop / 62) * (curve.sway || 0) * Math.min(1, drop / 20);
      const dx = Math.cos(drop / 62) * (curve.sway || 0) / 62;
      return { x: curve.end.x + sway, y: curve.end.y + drop, tx: dx, ty: 1 };
    }
    for (let i = 1; i < curve.samples.length; i += 1) {
      const next = curve.samples[i];
      if (held > next.d) continue;
      const prev = curve.samples[i - 1];
      const span = Math.max(0.001, next.d - prev.d);
      const t = (held - prev.d) / span;
      return {
        x: lerp(prev.x, next.x, t),
        y: lerp(prev.y, next.y, t),
        tx: next.x - prev.x,
        ty: next.y - prev.y
      };
    }
    return { x: curve.end.x, y: curve.end.y, tx: 0, ty: 1 };
  }

  function pairPoint(rail, curve, dist, col, size) {
    const point = pathPose(curve, dist);
    const span = Math.hypot(point.tx, point.ty) || 1;
    let nx = -point.ty / span;
    let ny = point.tx / span;
    if (nx < 0 || (Math.abs(nx) < 0.2 && ny > 0)) {
      nx = -nx;
      ny = -ny;
    }
    const side = col === 0 ? -1 : 1;
    const half = (rail.size + rail.gap) / 2;
    return {
      x: point.x + nx * half * side - size / 2,
      y: point.y + ny * half * side - size / 2
    };
  }

  function pointAlong(points, t) {
    const lengths = [];
    let total = 0;
    for (let i = 1; i < points.length; i += 1) {
      const dist = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      lengths.push(dist);
      total += dist;
    }
    if (total < 0.001) return { x: points[points.length - 1].x, y: points[points.length - 1].y };
    let walk = clamp01(t) * total;
    for (let i = 0; i < lengths.length; i += 1) {
      if (walk > lengths[i] && i < lengths.length - 1) {
        walk -= lengths[i];
        continue;
      }
      const u = lengths[i] < 0.001 ? 1 : walk / lengths[i];
      return {
        x: lerp(points[i].x, points[i + 1].x, u),
        y: lerp(points[i].y, points[i + 1].y, u)
      };
    }
    return { x: points[points.length - 1].x, y: points[points.length - 1].y };
  }

  function routeClockwise(start, slot, t, size, rail, curve, dist, col) {
    const frame = blob.getBoundingClientRect();
    const cx = (frame.left + frame.right) / 2;
    const cy = (frame.top + frame.bottom) / 2;
    const sx = start.x + (start.size || size) / 2;
    const sy = start.y + (start.size || size) / 2;
    const exit = curve.samples[0];
    let angle = Math.atan2(sy - cy, sx - cx);
    let exitAngle = Math.atan2(exit.y - cy, exit.x - cx);
    let delta = exitAngle - angle;
    while (delta < 0) delta += Math.PI * 2;
    const startRadius = Math.max(frame.width / 2 + size * 0.72, Math.hypot(sx - cx, sy - cy));
    const exitRadius = Math.max(frame.width / 2 + size + 8, Math.hypot(exit.x - cx, exit.y - cy));
    const points = [{ x: start.x, y: start.y }];
    const topLimit = Math.max(rail.startY, frame.top + frame.height * 0.2);
    if (sy < topLimit) {
      points.push({
        x: lerp(sx, exit.x, 0.55) - size / 2,
        y: Math.max(sy, lerp(topLimit, exit.y, 0.45)) - size / 2
      });
      points.push({ x: exit.x - size / 2, y: exit.y - size / 2 });
    } else {
      const arcSteps = 10;
      for (let i = 1; i <= arcSteps; i += 1) {
        const u = i / arcSteps;
        const a = angle + delta * u;
        const radius = lerp(startRadius, exitRadius, u);
        points.push({
          x: cx + Math.cos(a) * radius - size / 2,
          y: Math.max(topLimit, cy + Math.sin(a) * radius) - size / 2
        });
      }
    }
    const ropeSteps = 8;
    for (let i = 1; i <= ropeSteps; i += 1) {
      const ropeDist = dist * (i / ropeSteps);
      points.push(pairPoint(rail, curve, ropeDist, col, size));
    }
    points.push({ x: slot.x, y: slot.y });
    return pointAlong(points, t);
  }

  function destRect(item) {
    if (!item.source) return { x: 0, y: 0, size: 42 };
    const rect = item.source.getBoundingClientRect();
    return { x: rect.left, y: rect.top, size: rect.width || 42 };
  }

  function faceBox() {
    const frame = blob.getBoundingClientRect();
    return {
      left: frame.left + frame.width * 0.2,
      top: frame.top + frame.height * 0.18,
      right: frame.right - frame.width * 0.2,
      bottom: frame.bottom - frame.height * 0.28
    };
  }

  function nudgeOut(x, y, size, obstacle, cx, cy) {
    const box = boxAt(x, y, size);
    if (!obstacle || !overlaps(box, obstacle, 8)) return { x: x, y: y };
    const icx = x + size / 2;
    const icy = y + size / 2;
    let dx = icx - cx;
    let dy = icy - cy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    let nx = x;
    let ny = y;
    for (let step = 0; step < 18; step += 1) {
      nx += dx * 3;
      ny += dy * 3;
      if (!overlaps(boxAt(nx, ny, size), obstacle, 8)) break;
    }
    if (chip && overlaps(boxAt(nx, ny, size), chip.getBoundingClientRect(), 8)) {
      ny = chip.getBoundingClientRect().bottom + 10;
    }
    return { x: nx, y: ny };
  }

  function haloLayout() {
    const frame = blob.getBoundingClientRect();
    const chipRect = chip ? chip.getBoundingClientRect() : null;
    const cx = frame.left + frame.width / 2;
    const cy = frame.top + frame.height / 2;
    const compact = isCompact();
    const size = Math.max(17, Math.min(compact ? 19 : 23, frame.width / 18 + 3));
    const rings = items.length > 20 ? 2 : 1;
    const face = faceBox();
    const positions = [];

    items.forEach(function (_, index) {
      const ring = rings === 2 ? index % 2 : 0;
      const ringCount = rings === 2 ? Math.ceil(items.length / 2) : items.length;
      const ringIndex = rings === 2 ? Math.floor(index / 2) : index;
      const angle = -Math.PI / 2 + (ringIndex / ringCount) * Math.PI * 2 + (ring ? 0.16 : 0);
      let rx = frame.width / 2 + size + 10 + ring * (size + 6);
      let ry = frame.height / 2 + size + 8 + ring * (size + 6);
      if (portraitOnScreen()) {
        const maxRx = Math.min(cx - 4, window.innerWidth - cx - size - 4);
        const maxRy = Math.min(cy - 4, window.innerHeight - cy - size - 4);
        if (maxRx > 40) rx = Math.min(rx, maxRx);
        if (maxRy > 40) ry = Math.min(ry, Math.max(ry * 0.92, maxRy));
      }
      let x = cx + Math.cos(angle) * rx - size / 2;
      let y = cy + Math.sin(angle) * ry - size / 2;
      const pushed = nudgeOut(x, y, size, face, cx, cy);
      x = pushed.x;
      y = pushed.y;
      if (chipRect && overlaps(boxAt(x, y, size), chipRect, 10)) {
        const fan = (index % 4) - 1.5;
        y = chipRect.bottom + 8 + Math.abs(fan) * 3;
        x = cx + fan * (size + 6) - size / 2;
      }
      const work = document.querySelector(".hero .work-mock");
      if (work) {
        const workRect = work.getBoundingClientRect();
        if (overlaps(boxAt(x, y, size), workRect, 8)) {
          y = Math.min(y, workRect.top - size - 8);
          if (overlaps(boxAt(x, y, size), workRect, 8)) {
            x = x + size / 2 < cx ? workRect.left - size - 8 : workRect.right + 8;
          }
        }
      }
      const icx = x + size / 2;
      const icy = y + size / 2;
      let dx = icx - cx;
      let dy = icy - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const minDist = frame.width / 2 + size / 2 + 5;
      if (dist < minDist) {
        dx /= dist;
        dy /= dist;
        x = cx + dx * minDist - size / 2;
        y = cy + dy * minDist - size / 2;
      }
      if (chipRect && overlaps(boxAt(x, y, size), chipRect, 8)) {
        y = chipRect.bottom + 8;
      }
      x = Math.max(4, Math.min(window.innerWidth - size - 4, x));
      if (portraitOnScreen()) {
        y = Math.max(4, Math.min(window.innerHeight - size - 4, y));
      }
      if (overlaps(boxAt(x, y, size), face, 4)) {
        x = cx + Math.cos(angle) * (frame.width / 2 + size + 6) - size / 2;
        y = cy + Math.sin(angle) * (frame.height / 2 + size + 5) - size / 2;
      }
      positions.push({
        x: x,
        y: y,
        size: size,
        rotation: 0
      });
    });

    function clearHeroObstacles() {
      const obstacles = Array.from(document.querySelectorAll(
        ".hero-text, .hero-chip, .hero .work-mock, .hero .cmd-panel, .hero-actions, .theme-toggle, .header-toggle"
      )).map(function (node) {
        return node.getBoundingClientRect();
      }).filter(function (rect) {
        return rect.width > 2 && rect.height > 2;
      });
      const chipRect = chip ? chip.getBoundingClientRect() : null;
      const used = [];

      function hitsObstacle(x, y, size) {
        return obstacles.some(function (rect) {
          return overlaps(boxAt(x, y, size), rect, 6);
        });
      }

      function slotBlocked(x, y, size) {
        return hitsObstacle(x, y, size) || overlaps(boxAt(x, y, size), face, 2);
      }

      function takeSlot(size) {
        const gap = size + 7;
        const candidates = [];
        const baseY = chipRect ? chipRect.bottom + 8 : frame.bottom + 8;
        for (let row = 0; row < 6; row += 1) {
          for (let col = 0; col < 4; col += 1) {
            candidates.push({
              x: frame.left + col * gap,
              y: baseY + row * gap
            });
            candidates.push({
              x: frame.left - size - 8,
              y: frame.top + 8 + row * gap
            });
          }
          candidates.push({
            x: frame.left,
            y: baseY + row * gap
          });
          candidates.push({
            x: frame.left + gap,
            y: baseY + row * gap
          });
        }
        for (let i = 0; i < candidates.length; i += 1) {
          const viewW = document.documentElement.clientWidth || window.innerWidth;
          const x = Math.max(4, Math.min(viewW - size - 4, candidates[i].x));
          const y = Math.max(4, Math.min(window.innerHeight - size - 4, candidates[i].y));
          if (slotBlocked(x, y, size)) continue;
          if (used.some(function (slot) { return Math.hypot(slot.x - x, slot.y - y) < gap - 1; })) continue;
          used.push({ x: x, y: y });
          return { x: x, y: y };
        }
        const viewW = document.documentElement.clientWidth || window.innerWidth;
        const parkGap = size + 6;
        const parkCol = used.length % 2;
        const parkRow = Math.floor(used.length / 2);
        const fallback = {
          x: Math.max(4, Math.min(viewW - size - 4, frame.left + parkCol * parkGap)),
          y: Math.max(64, Math.min(window.innerHeight - size - 4, (chipRect ? chipRect.bottom + 8 : frame.bottom + 8) + parkRow * parkGap))
        };
        used.push(fallback);
        return fallback;
      }

      positions.forEach(function (pos) {
        if (!hitsObstacle(pos.x, pos.y, pos.size)) {
          used.push({ x: pos.x, y: pos.y });
          return;
        }
        const slot = takeSlot(pos.size);
        pos.x = slot.x;
        pos.y = slot.y;
      });
    }

    function separateIcons() {
      for (let pass = 0; pass < 8; pass += 1) {
        for (let a = 0; a < positions.length; a += 1) {
          for (let b = a + 1; b < positions.length; b += 1) {
            const first = positions[a];
            const second = positions[b];
            const ax = first.x + first.size / 2;
            const ay = first.y + first.size / 2;
            const bx = second.x + second.size / 2;
            const by = second.y + second.size / 2;
            let dx = bx - ax;
            let dy = by - ay;
            const dist = Math.hypot(dx, dy) || 0.01;
            const minDist = first.size + 6;
            if (dist >= minDist) continue;
            const push = (minDist - dist) / 2;
            dx /= dist;
            dy /= dist;
            first.x -= dx * push;
            first.y -= dy * push;
            second.x += dx * push;
            second.y += dy * push;
          }
        }
      }
    }

    function clearPortraitRing() {
      positions.forEach(function (pos) {
        const icx = pos.x + pos.size / 2;
        const icy = pos.y + pos.size / 2;
        let dx = icx - cx;
        let dy = icy - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = frame.width / 2 + pos.size / 2 + 5;
        if (dist < minDist) {
          dx /= dist;
          dy /= dist;
          pos.x = cx + dx * minDist - pos.size / 2;
          pos.y = cy + dy * minDist - pos.size / 2;
        }
        pos.x = Math.max(4, Math.min(window.innerWidth - pos.size - 4, pos.x));
        pos.y = Math.max(4, Math.min(window.innerHeight - pos.size - 4, pos.y));
      });
    }

    separateIcons();
    clearPortraitRing();
    separateIcons();
    clearPortraitRing();
    clearHeroObstacles();

    const viewW = document.documentElement.clientWidth || window.innerWidth;
    positions.forEach(function (pos) {
      pos.x = Math.max(4, Math.min(viewW - pos.size - 4, pos.x));
      pos.y = Math.max(4, Math.min(window.innerHeight - pos.size - 4, pos.y));
    });

    return positions;
  }

  function freezeSkillReveal() {
    ScrollTrigger.getAll().forEach(function (st) {
      const el = st.trigger;
      if (el && (el === skills || (el.closest && el.closest("#skills")))) {
        st.kill();
      }
    });
    gsap.set("#skills, #skills .container, #skills .skills-category, #skills .section-title", {
      clearProps: "opacity,transform,translate,rotate,scale"
    });
  }

  function setSettled(item, settled) {
    item.settled = settled;
    item.card.classList.toggle("is-icon-settled", settled);
    item.el.classList.toggle("is-settled", settled);
  }

  function clearFlipProps(el) {
    el.style.minWidth = "";
    el.style.minHeight = "";
    el.style.maxWidth = "";
    el.style.maxHeight = "";
    el.style.padding = "";
    el.style.gridArea = "";
    el.style.transition = "";
  }

  function place(item, pose, opacity) {
    clearFlipProps(item.el);
    gsap.set(item.el, {
      x: pose.x,
      y: pose.y,
      width: pose.size,
      height: pose.size,
      rotation: pose.rotation || 0,
      opacity: opacity,
      scale: pose.scale || 1,
      force3D: true
    });
  }

  const flyEase = window.gsap ? gsap.parseEase("power2.inOut") : function (t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };
  const FLY_MS = 700;
  const RETURN_MS = 680;

  function skillsOutOfView() {
    return skills.getBoundingClientRect().top > window.innerHeight * 0.92;
  }

  function categoryShown(index) {
    const category = categories[index];
    if (!category) return false;
    const rect = category.getBoundingClientRect();
    return rect.top < window.innerHeight + 8 && rect.bottom > 48;
  }

  function sectionReady(index, now) {
    if (!categoryShown(index)) return false;
    if (index === 0) return true;
    if (!sectionStartedAt[index - 1]) return false;
    return now - sectionStartedAt[index - 1] >= 280;
  }

  function currentPose(item, fallback) {
    const rect = item.el.getBoundingClientRect();
    if (!rect.width) return fallback;
    return { x: rect.left, y: rect.top, size: rect.width };
  }

  function finishSettle(item) {
    if (item.flip) {
      item.flip.kill();
      item.flip = null;
    }
    item.flying = false;
    item.returning = false;
    item.flyFrom = null;
    clearFlipProps(item.el);
    place(item, destRect(item), 0);
    setSettled(item, true);
  }

  function releaseSettle(item) {
    item.settleId += 1;
    if (item.flip) {
      item.flip.kill();
      item.flip = null;
    }
    item.flying = false;
    item.flyFrom = null;
    item.queuedReturn = false;
    setSettled(item, false);
    item.el.classList.remove("is-settled");
    clearFlipProps(item.el);
  }

  function beginReturn(item) {
    const dest = destRect(item);
    const from = item.settled ? dest : currentPose(item, dest);
    place(item, from, 1);
    releaseSettle(item);
    item.returning = true;
    item.returnFrom = from;
    item.returnAt = performance.now();
  }

  function trainPose(index, start, rail, curve, progress, settleStart) {
    const formEnd = 0.12;
    const pairCount = Math.ceil(items.length / 2);
    const descendT = phase(Math.min(progress, settleStart), formEnd, settleStart);
    const downTravel = Math.max(window.innerHeight * 0.72, 520);
    const headDist = (pairCount - 1) * rail.step + descendT * (curve.length + downTravel);
    const pair = Math.floor(index / 2);
    const col = index % 2;
    const dist = Math.max(0, headDist - pair * rail.step);
    if (progress < 0.015) {
      return {
        x: start.x,
        y: start.y,
        size: start.size,
        rotation: 0,
        scale: 1
      };
    }
    const slot = pairPoint(rail, curve, dist, col, rail.size);
    const gatherT = portraitOnScreen()
      ? phase(progress, 0.015, 0.055)
      : phase(progress, 0.015, 0.08);
    let moved;
    if (gatherT >= 1) {
      moved = slot;
    } else if (!portraitOnScreen()) {
      moved = { x: lerp(start.x, slot.x, gatherT), y: lerp(start.y, slot.y, gatherT) };
    } else {
      moved = routeClockwise(start, slot, gatherT, rail.size, rail, curve, dist, col);
    }
    return {
      x: moved.x,
      y: moved.y,
      size: gatherT < 1 ? lerp(start.size, rail.size, gatherT) : rail.size,
      rotation: 0,
      scale: 1
    };
  }

  function render(progress) {
    lastProgress = progress;
    const compact = isCompact();
    let halo;
    if (progress < 0.012 && portraitOnScreen()) {
      halo = haloLayout();
      rememberHalo(halo);
    } else if (portraitOnScreen() && haloOffsets.length) {
      halo = haloFromOffsets();
    } else {
      halo = cachedHalo.length ? cachedHalo : haloLayout();
    }
    const rail = railLayout();
    const curve = snakeCurve(rail);
    const settleStart = compact ? 0.78 : 0.82;
    const now = performance.now();
    const leaving = skillsOutOfView();
    if (leaving) {
      for (let i = 0; i < sectionStartedAt.length; i += 1) sectionStartedAt[i] = 0;
    }

    items.forEach(function (item, index) {
      const start = halo[index];
      const dest = destRect(item);
      if (!start) return;

      const poseOnRail = trainPose(index, start, rail, curve, progress, settleStart);

      if (leaving && item.flying && !item.returning) {
        beginReturn(item);
      } else if (leaving && item.settled && !item.returning) {
        if (!item.queuedReturn) {
          item.queuedReturn = true;
          item.returnAt = now + (categories.length - 1 - item.categoryIndex) * 80 + item.localIndex * 18;
        }
        if (now >= item.returnAt) beginReturn(item);
        else {
          place(item, dest, 0);
          return;
        }
      } else if (!leaving && sectionReady(item.categoryIndex, now)) {
        item.queuedReturn = false;
        if (!sectionStartedAt[item.categoryIndex]) sectionStartedAt[item.categoryIndex] = now;
        if (item.returning) {
          item.returning = false;
          item.returnFrom = null;
        }
        if (!item.settled && !item.flying) {
          item.flying = true;
          item.flyFrom = null;
          item.flyAt = now + item.localIndex * 28;
        }
      } else if (!leaving) {
        item.queuedReturn = false;
      }

      if (item.returning) {
        const t = flyEase(clamp01((now - item.returnAt) / RETURN_MS));
        const from = item.returnFrom || dest;
        const pose = {
          x: lerp(from.x, poseOnRail.x, t),
          y: lerp(from.y, poseOnRail.y, t),
          size: lerp(from.size, poseOnRail.size, t),
          rotation: 0,
          scale: 1
        };
        if (t >= 1) {
          item.returning = false;
          item.returnFrom = null;
        }
        place(item, pose, 1);
        return;
      }

      if (item.flying) {
        if (now < item.flyAt) {
          place(item, poseOnRail, 1);
          return;
        }
        if (!item.flyFrom) item.flyFrom = currentPose(item, poseOnRail);
        const t = flyEase(clamp01((now - item.flyAt) / FLY_MS));
        const pose = {
          x: lerp(item.flyFrom.x, dest.x, t),
          y: lerp(item.flyFrom.y, dest.y, t),
          size: lerp(item.flyFrom.size, dest.size, t),
          rotation: 0,
          scale: 1
        };
        if (t >= 1) {
          finishSettle(item);
          return;
        }
        place(item, pose, 1);
        return;
      }

      if (item.settled) {
        place(item, dest, 0);
        return;
      }

      let pose = poseOnRail;
      if (progress > 0.015 && portraitOnScreen()) {
        const frame = blob.getBoundingClientRect();
        const overlapsPortrait = pose.x < frame.right - 2 && pose.x + pose.size > frame.left + 2 && pose.y < frame.bottom - 2 && pose.y + pose.size > Math.max(frame.top, 0) + 2;
        if (overlapsPortrait) {
          pose.x = Math.max(pose.x, frame.right + 12 + (index % 2) * (pose.size + 5));
        }
      }
      const viewW = document.documentElement.clientWidth || window.innerWidth;
      if (pose.x + pose.size > viewW - 3) pose.x = viewW - pose.size - 3;
      if (pose.x < 3) pose.x = 3;
      const onRail = pose.x >= rail.x - 10;
      const widget = document.querySelector(".whatsapp-launch");
      const widgetTop = widget ? widget.getBoundingClientRect().top - 8 : window.innerHeight;
      const hideBelowWidget = onRail && pose.y + pose.size > widgetTop;
      const hideForControl = progress > 0.03 && hitsHeaderControl(pose);
      const hideForContent = progress > 0.015 && !onRail && hitsContent(pose);
      place(item, pose, hideForControl || hideForContent || hideBelowWidget ? 0 : 1);
    });
  }

  function tick() {
    if (!ticking) return;
    const target = liveProgress();
    shownProgress += (target - shownProgress) * 0.16;
    if (Math.abs(target - shownProgress) < 0.0005) shownProgress = target;
    render(shownProgress);
    requestAnimationFrame(tick);
  }

  function playEntrance() {
    if (entered) return;
    entered = true;
    const halo = haloLayout();
    rememberHalo(halo);
    items.forEach(function (item, index) {
      const start = halo[index];
      gsap.set(item.el, {
        x: start.x,
        y: start.y + 16,
        width: start.size,
        height: start.size,
        opacity: 0,
        scale: 0.45,
        rotation: 0
      });
    });
    gsap.to(items.map(function (item) { return item.el; }), {
      y: function (i) { return (cachedHalo[i] || haloLayout()[i]).y; },
      opacity: 1,
      scale: 1,
      duration: 0.62,
      stagger: 0.028,
      ease: "power3.out",
      delay: 0.35,
      onComplete: function () {
        shownProgress = liveProgress();
        ticking = true;
        requestAnimationFrame(tick);
      }
    });
  }

  function start() {
    document.body.classList.add("tech-orbit-on");
    freezeSkillReveal();
    playEntrance();

    trigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: function () {
        return Math.max(1, currentScroll() + skills.getBoundingClientRect().top - window.innerHeight * 0.18);
      },
      scrub: 0.35,
      invalidateOnRefresh: true,
      onRefresh: function () {
        lastProgress = liveProgress();
        if (!ticking) render(shownProgress || lastProgress);
      },
      onUpdate: function () {
        lastProgress = liveProgress();
        if (!ticking) render(shownProgress || lastProgress);
      }
    });

    window.addEventListener("resize", function () {
      if (portraitOnScreen()) {
        rememberHalo(haloLayout());
        cachedSnakeOrigin = null;
      }
      ScrollTrigger.refresh();
    });
    window.addEventListener("themechange", function () {
      lastProgress = liveProgress();
    });
  }

  function bootOrbit() {
    if (
      document.documentElement.classList.contains("portrait-loading") ||
      document.documentElement.classList.contains("portrait-arriving")
    ) {
      document.addEventListener("portrait-entered", start, { once: true });
      return;
    }
    start();
  }

  if (document.readyState === "complete") bootOrbit();
  else window.addEventListener("load", bootOrbit);
})();
