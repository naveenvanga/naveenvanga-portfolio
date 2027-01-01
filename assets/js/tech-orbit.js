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
    return {
      card: card,
      source: source,
      el: el,
      settled: false,
      flip: null,
      settleId: 0
    };
  });

  let trigger = null;
  let ticking = false;
  let lastProgress = 0;
  let shownProgress = 0;
  let entered = false;
  let cachedHalo = [];
  let cachedFall = [];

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
    const nodes = document.querySelectorAll("#hero .container, #about .container, #skills .container, .main .container");
    let right = 0;
    nodes.forEach(function (node) {
      const rect = node.getBoundingClientRect();
      if (rect.width) right = Math.max(right, rect.right);
    });
    return right || Math.min(window.innerWidth - 24, 1120);
  }

  function rightLane() {
    const left = contentRight() + 3;
    const right = window.innerWidth - 4;
    const width = right - left;
    return {
      left: left,
      right: right,
      width: width,
      usable: width >= 12 && window.innerWidth >= 992
    };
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
        rotation: (index % 7) * 4 - 12
      });
    });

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

    return positions;
  }

  function fallLayout() {
    const cols = 4;
    const rows = Math.ceil(items.length / cols);
    const lane = rightLane();
    const gap = window.innerWidth < 768 ? 6 : 8;
    const maxGridH = Math.max(180, window.innerHeight - 96);
    const sizeFromHeight = Math.floor((maxGridH - gap * (rows - 1)) / rows);
    let size = Math.max(22, Math.min(window.innerWidth < 768 ? 28 : 34, sizeFromHeight));
    let zig = Math.round((size + gap) / 2);
    if (lane.usable && lane.width >= 120) {
      const fit = Math.floor((lane.width - 16 - gap * (cols - 1) - zig) / cols);
      size = Math.max(22, Math.min(size, fit));
      zig = Math.round((size + gap) / 2);
    }
    const gridW = cols * size + (cols - 1) * gap + zig;
    const gridH = rows * size + (rows - 1) * gap;
    let originX = window.innerWidth - gridW - 14;
    if (lane.usable && lane.width >= gridW + 8) {
      originX = lane.left + Math.max(4, (lane.width - gridW) / 2);
    }
    originX = Math.max(8, Math.min(window.innerWidth - gridW - 8, originX));
    const originY = Math.max(72, Math.min(window.innerHeight - gridH - 18, (window.innerHeight - gridH) / 2));
    const positions = [];

    items.forEach(function (_, index) {
      const col = index % cols;
      const row = Math.floor(index / cols);
      positions.push({
        x: originX + (row % 2 === 1 ? zig : 0) + col * (size + gap),
        y: originY + row * (size + gap),
        size: size,
        rotation: 0
      });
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

  function finishSettle(item, settleId) {
    if (settleId && item.settleId !== settleId) return;
    if (liveProgress() < 0.9) return;
    if (item.flip) {
      item.flip.kill();
      item.flip = null;
    }
    clearFlipProps(item.el);
    place(item, destRect(item), 0);
    setSettled(item, true);
  }

  function springSettle(item) {
    const dest = destRect(item);
    const settleId = ++item.settleId;
    const offscreen = dest.y > window.innerHeight + 40 || dest.y + dest.size < -40;
    if (!window.Flip || offscreen) {
      finishSettle(item, settleId);
      return;
    }
    const state = Flip.getState(item.el);
    place(item, { x: dest.x, y: dest.y, size: dest.size, rotation: 0 }, 1);
    try {
      item.flip = Flip.from(state, {
        duration: 0.46,
        ease: "back.out(1.7)",
        absolute: true,
        onComplete: function () {
          item.flip = null;
          finishSettle(item, settleId);
        },
        onInterrupt: function () {
          item.flip = null;
          if (liveProgress() >= 0.9) finishSettle(item, settleId);
        }
      });
    } catch (error) {
      finishSettle(item, settleId);
    }
    window.setTimeout(function () {
      if (!item.settled) finishSettle(item, settleId);
    }, 640);
  }

  function releaseSettle(item) {
    item.settleId += 1;
    if (item.flip) {
      item.flip.kill();
      item.flip = null;
    }
    setSettled(item, false);
    item.el.classList.remove("is-settled");
    clearFlipProps(item.el);
  }

  function render(progress) {
    lastProgress = progress;
    const now = performance.now() / 1000;
    const compact = isCompact();
    if (progress < 0.04 && portraitOnScreen()) cachedHalo = haloLayout();
    const halo = cachedHalo.length ? cachedHalo : haloLayout();
    if (!cachedFall.length) cachedFall = fallLayout();
    const fall = cachedFall;
    const fallEnd = compact ? 0.36 : 0.48;
    const settleStart = compact ? 0.46 : 0.58;
    const fallEase = gsap.parseEase("power2.inOut");
    const settleEase = gsap.parseEase("power3.inOut");

    items.forEach(function (item, index) {
      const start = halo[index];
      const dropped = fall[index];
      const dest = destRect(item);
      if (!start || !dropped) return;

      const fallT = fallEase(staggered(phase(progress, 0.04, fallEnd), index, 0.16));
      const settleT = settleEase(staggered(phase(progress, settleStart, 0.96), index, 0.18));
      const sideReady = clamp01((fallT - 0.82) / 0.18) * (1 - settleT);
      const wave = Math.sin(now * 3.1 + index * 0.55);
      const bounce = wave * 6 * sideReady;

      let pose;
      if (settleT <= 0) {
        pose = {
          x: lerp(start.x, dropped.x, fallT),
          y: lerp(start.y, dropped.y, fallT) + bounce,
          size: lerp(start.size, dropped.size, fallT),
          rotation: lerp(start.rotation || 0, 0, fallT),
          scale: 1 + Math.max(0, wave) * 0.06 * sideReady
        };
      } else {
        pose = {
          x: lerp(dropped.x, dest.x, settleT),
          y: lerp(dropped.y, dest.y, settleT),
          size: lerp(dropped.size, dest.size, settleT),
          rotation: 0,
          scale: 1
        };
      }

      const shouldSettle = progress >= 0.985 && settleT >= 0.98;
      if (shouldSettle) {
        if (!item.settled) {
          place(item, { x: dest.x, y: dest.y, size: dest.size, rotation: 0 }, 0);
          setSettled(item, true);
        }
        return;
      }

      if (item.settled || item.flip) releaseSettle(item);
      place(item, pose, 1);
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
    cachedHalo = halo;
    items.forEach(function (item, index) {
      const start = halo[index];
      gsap.set(item.el, {
        x: start.x,
        y: start.y + 16,
        width: start.size,
        height: start.size,
        opacity: 0,
        scale: 0.45,
        rotation: start.rotation
      });
    });
    gsap.to(items.map(function (item) { return item.el; }), {
      y: function (i) { return haloLayout()[i].y; },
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
        cachedFall = fallLayout();
        lastProgress = liveProgress();
        if (!ticking) render(shownProgress || lastProgress);
      },
      onUpdate: function () {
        lastProgress = liveProgress();
        if (!ticking) render(shownProgress || lastProgress);
      }
    });

    window.addEventListener("resize", function () {
      if (portraitOnScreen()) cachedHalo = haloLayout();
      cachedFall = fallLayout();
      ScrollTrigger.refresh();
    });
    window.addEventListener("themechange", function () {
      lastProgress = liveProgress();
    });
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
