(function () {
  "use strict";

  const frame = document.querySelector(".particle-portrait");
  const canvas = frame && frame.querySelector(".particle-canvas");
  const image = frame && frame.querySelector("img");
  if (!frame || !canvas || !image) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0, inside: false, moved: false };
  let renderer = null;
  let scene = null;
  let camera = null;
  let mesh = null;
  let material = null;
  let touch = null;
  let width = 0;
  let height = 0;
  let raf = 0;
  let running = false;
  let clock = 0;
  let lastTime = 0;

  const vertexShader = `
    precision highp float;
    attribute float pindex;
    attribute vec3 position;
    attribute vec3 offset;
    attribute vec2 uv;
    attribute float angle;
    uniform mat4 modelViewMatrix;
    uniform mat4 projectionMatrix;
    uniform float uTime;
    uniform float uRandom;
    uniform float uDepth;
    uniform float uSize;
    uniform float uLight;
    uniform vec2 uTextureSize;
    uniform sampler2D uTexture;
    uniform sampler2D uTouch;
    varying vec2 vPUv;
    varying vec2 vUv;
    varying float vGrey;
    varying float vFade;

    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m;
      m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x = a0.x * x0.x + h.x * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float random(float n) {
      return fract(sin(n) * 43758.5453123);
    }

    void main() {
      vUv = uv;
      vec2 puv = vec2(offset.x / uTextureSize.x, 1.0 - (offset.y / uTextureSize.y));
      vPUv = puv;
      vec4 colA = texture2D(uTexture, puv);
      float grey = colA.r * 0.21 + colA.g * 0.71 + colA.b * 0.07;
      vGrey = grey;

      vec3 displaced = offset;
      displaced.y = uTextureSize.y - offset.y;
      displaced.xy += vec2(random(pindex) - 0.5, random(offset.x + pindex) - 0.5) * uRandom;
      float rndz = random(pindex) + snoise(vec2(pindex * 0.1, uTime * 0.1));
      displaced.z += rndz * (random(pindex) * 2.0 * uDepth);
      displaced.xy -= uTextureSize * 0.5;

      float t = texture2D(uTouch, puv).r;
      displaced.z += t * 28.0 * rndz;
      displaced.x += cos(angle) * t * 36.0 * rndz;
      displaced.y += sin(angle) * t * 36.0 * rndz;

      float lifted = pow(clamp(grey, 0.0, 1.0), 0.55);
      float tone = uLight > 0.5 ? max(1.0 - grey, 0.16) : max(lifted, 0.4);
      float sideFade = smoothstep(0.0, 0.07, puv.x) * smoothstep(0.0, 0.07, 1.0 - puv.x);
      float bottomFade = smoothstep(0.0, 0.07, puv.y);
      vFade = sideFade * bottomFade;
      float psize = (snoise(vec2(uTime, pindex) * 0.5) + 2.0);
      psize *= tone;
      psize *= uSize;
      psize *= mix(0.22, 1.0, vFade);

      vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
      mvPosition.xyz += position * psize;
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const fragmentShader = `
    precision highp float;
    uniform float uLight;
    varying vec2 vUv;
    varying float vGrey;
    varying float vFade;

    void main() {
      float radius = 0.5;
      float dist = radius - distance(vUv, vec2(0.5));
      float t = smoothstep(0.0, 0.28, dist);
      float darkVis = pow(clamp(vGrey, 0.0, 1.0), 0.62);
      vec3 darkTone = mix(vec3(0.70, 0.82, 0.96), vec3(0.97, 0.99, 1.0), darkVis);
      vec3 lightTone = vec3(0.04, 0.13, 0.28);
      vec3 color = uLight > 0.5 ? lightTone : darkTone;
      float alpha = t * (uLight > 0.5 ? (0.38 + (1.0 - vGrey) * 0.58) : (0.64 + darkVis * 0.36));
      alpha *= vFade;
      gl_FragColor = vec4(color, alpha);
    }
  `;

  function isLight() {
    return document.documentElement.classList.contains("light-theme");
  }

  function isBackdrop(r, g, b, a) {
    if (a < 160) return true;
    return r + g + b < 28;
  }

  function backdropMask(pixels, width, height) {
    const mask = new Uint8Array(width * height);
    const stack = [];

    function visit(x, y) {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const idx = y * width + x;
      if (mask[idx]) return;
      const i = idx * 4;
      if (!isBackdrop(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3])) return;
      mask[idx] = 1;
      stack.push(idx);
    }

    for (let x = 0; x < width; x += 1) {
      visit(x, 0);
      visit(x, height - 1);
    }
    for (let y = 0; y < height; y += 1) {
      visit(0, y);
      visit(width - 1, y);
    }

    while (stack.length) {
      const idx = stack.pop();
      const x = idx % width;
      const y = (idx - x) / width;
      visit(x + 1, y);
      visit(x - 1, y);
      visit(x, y + 1);
      visit(x, y - 1);
    }
    return mask;
  }

  function easeOutSine(t) {
    return Math.sin((t * Math.PI) / 2);
  }

  function createTouchTexture() {
    const size = 64;
    const maxAge = 120;
    const radius = 0.16;
    const trail = [];
    const touchCanvas = document.createElement("canvas");
    touchCanvas.width = size;
    touchCanvas.height = size;
    const ctx = touchCanvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(touchCanvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    function drawTouch(point) {
      const pos = { x: point.x * size, y: (1 - point.y) * size };
      let intensity = 1;
      if (point.age < maxAge * 0.3) {
        intensity = easeOutSine(point.age / (maxAge * 0.3));
      } else {
        intensity = easeOutSine(1 - (point.age - maxAge * 0.3) / (maxAge * 0.7));
      }
      intensity *= point.force;
      const r = size * radius * intensity;
      if (r < 0.4) return;
      const grd = ctx.createRadialGradient(pos.x, pos.y, r * 0.25, pos.x, pos.y, r);
      grd.addColorStop(0, "rgba(255,255,255,0.38)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath();
      ctx.fillStyle = grd;
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return {
      texture: texture,
      addTouch: function (x, y) {
        let force = 0.42;
        const last = trail[trail.length - 1];
        if (last) {
          const dx = last.x - x;
          const dy = last.y - y;
          force = Math.min(Math.max(dx * dx + dy * dy, 0) * 14000, 1);
          force = Math.max(force, 0.36);
        }
        trail.push({ x: x, y: y, age: 0, force: force });
      },
      update: function () {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, size, size);
        for (let i = trail.length - 1; i >= 0; i -= 1) {
          trail[i].age += 1;
          if (trail[i].age > maxAge) trail.splice(i, 1);
        }
        for (let i = 0; i < trail.length; i += 1) drawTouch(trail[i]);
        texture.needsUpdate = true;
      }
    };
  }

  function samplePortrait(source) {
    const maxSide = width < 340 ? 112 : 148;
    const aspect = source.width / Math.max(source.height, 1);
    const sampleW = aspect >= 1 ? maxSide : Math.max(1, Math.round(maxSide * aspect));
    const sampleH = aspect >= 1 ? Math.max(1, Math.round(maxSide / aspect)) : maxSide;
    const sample = document.createElement("canvas");
    sample.width = sampleW;
    sample.height = sampleH;
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.clearRect(0, 0, sampleW, sampleH);
    sctx.drawImage(source, 0, 0, sampleW, sampleH);
    const pixels = sctx.getImageData(0, 0, sampleW, sampleH).data;
    const count = sampleW * sampleH;
    let transparent = 0;
    for (let i = 0; i < count; i += 1) {
      if (pixels[i * 4 + 3] < 160) transparent += 1;
    }
    let background;
    if (transparent > sampleW) {
      background = new Uint8Array(count);
      for (let i = 0; i < count; i += 1) {
        if (pixels[i * 4 + 3] < 160) background[i] = 1;
      }
    } else {
      background = backdropMask(pixels, sampleW, sampleH);
    }
    return { width: sampleW, height: sampleH, size: Math.max(sampleW, sampleH), canvas: sample, pixels: pixels, background: background };
  }

  function buildMesh(sampled) {
    const sampleW = sampled.width;
    const sampleH = sampled.height;
    const count = sampleW * sampleH;
    let visible = 0;
    for (let i = 0; i < count; i += 1) {
      if (!sampled.background[i]) visible += 1;
    }
    if (!visible) return false;

    const geometry = new THREE.InstancedBufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array([
      -0.5, 0.5, 0,
      0.5, 0.5, 0,
      -0.5, -0.5, 0,
      0.5, -0.5, 0
    ]), 3);
    const uvs = new THREE.BufferAttribute(new Float32Array([
      0, 0,
      1, 0,
      0, 1,
      1, 1
    ]), 2);
    geometry.setAttribute("position", positions);
    geometry.setAttribute("uv", uvs);
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 2, 1, 2, 3, 1]), 1));

    const indices = new Float32Array(visible);
    const offsets = new Float32Array(visible * 3);
    const angles = new Float32Array(visible);
    let j = 0;
    for (let i = 0; i < count; i += 1) {
      if (sampled.background[i]) continue;
      offsets[j * 3] = i % sampleW;
      offsets[j * 3 + 1] = Math.floor(i / sampleW);
      indices[j] = i;
      angles[j] = Math.random() * Math.PI;
      j += 1;
    }
    geometry.setAttribute("pindex", new THREE.InstancedBufferAttribute(indices, 1));
    geometry.setAttribute("offset", new THREE.InstancedBufferAttribute(offsets, 3));
    geometry.setAttribute("angle", new THREE.InstancedBufferAttribute(angles, 1));
    geometry.instanceCount = visible;

    const texture = new THREE.CanvasTexture(sampled.canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;

    touch = createTouchTexture();
    material = new THREE.RawShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRandom: { value: reduceMotion ? 0.7 : 0.8 },
        uDepth: { value: reduceMotion ? 0.8 : 10 },
        uSize: { value: reduceMotion ? 0.78 : 0.32 },
        uLight: { value: isLight() ? 1 : 0 },
        uTextureSize: { value: new THREE.Vector2(sampleW, sampleH) },
        uTexture: { value: texture },
        uTouch: { value: touch.texture }
      },
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      depthTest: false,
      transparent: true
    });

    mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return true;
  }

  function resize() {
    const cssWidth = Math.max(1, Math.round(canvas.offsetWidth || canvas.getBoundingClientRect().width));
    const cssHeight = Math.max(1, Math.round(canvas.offsetHeight || canvas.getBoundingClientRect().height));
    if (cssWidth === width && cssHeight === height && renderer) return false;
    width = cssWidth;
    height = cssHeight;
    if (!renderer) return true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (mesh) fitCamera();
    return true;
  }

  function fitCamera() {
    const fovHeight = 2 * Math.tan((camera.fov * Math.PI) / 180 / 2) * camera.position.z;
    const fovWidth = fovHeight * camera.aspect;
    const tex = material.uniforms.uTextureSize.value;
    const scale = Math.min(fovWidth / tex.x, fovHeight / tex.y) * 0.96;
    mesh.scale.set(scale, scale, 1);
  }

  function draw() {
    if (!renderer || !mesh) return;
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running) return;
    const delta = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    clock += delta * 8;
    material.uniforms.uTime.value = clock;
    material.uniforms.uLight.value = isLight() ? 1 : 0;
    if (touch) {
      if (pointer.inside && pointer.moved) {
        touch.addTouch(pointer.x, pointer.y);
        pointer.moved = false;
      }
      touch.update();
    }
    draw();
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    lastTime = 0;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function pointerFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const canvasX = (event.clientX - rect.left) / Math.max(rect.width, 1);
    const canvasY = (event.clientY - rect.top) / Math.max(rect.height, 1);
    let x = canvasX;
    let y = 1 - canvasY;
    if (material && camera) {
      const fovHeight = 2 * Math.tan((camera.fov * Math.PI) / 180 / 2) * camera.position.z;
      const fovWidth = fovHeight * camera.aspect;
      const tex = material.uniforms.uTextureSize.value;
      const scale = Math.min(fovWidth / tex.x, fovHeight / tex.y) * 0.96;
      const meshW = (tex.x * scale) / fovWidth;
      const meshH = (tex.y * scale) / fovHeight;
      x = (canvasX - (1 - meshW) * 0.5) / Math.max(meshW, 0.001);
      y = 1 - (canvasY - (1 - meshH) * 0.5) / Math.max(meshH, 0.001);
    }
    pointer.inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    pointer.x = x;
    pointer.y = y;
    pointer.moved = pointer.inside;
  }

  function show() {
    if (reduceMotion || !window.gsap) {
      material.uniforms.uSize.value = 0.92;
      material.uniforms.uRandom.value = 1.15;
      material.uniforms.uDepth.value = 2.2;
      draw();
      return;
    }
    gsap.fromTo(material.uniforms.uSize, { value: 0.28 }, { value: 0.92, duration: 1 });
    gsap.to(material.uniforms.uRandom, { value: 1.2, duration: 1 });
    gsap.fromTo(material.uniforms.uDepth, { value: 22 }, { value: 2.4, duration: 1.4 });
  }

  function boot(source) {
    if (!window.THREE) {
      frame.classList.add("is-fallback");
      return;
    }
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (error) {
      frame.classList.add("is-fallback");
      return;
    }
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, 1, 1000);
    camera.position.z = 280;
    resize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();

    const sampled = samplePortrait(source);
    if (!buildMesh(sampled)) {
      frame.classList.add("is-fallback");
      return;
    }
    fitCamera();
    frame.classList.remove("is-fallback");
    frame.classList.add("is-ready");
    show();
    start();
  }

  function load() {
    if (image.complete && image.naturalWidth) {
      boot(image);
      return;
    }
    image.addEventListener("load", function () {
      boot(image);
    }, { once: true });
    image.addEventListener("error", function () {
      frame.classList.add("is-fallback");
    }, { once: true });
  }

  window.addEventListener("pointermove", pointerFromEvent);
  window.addEventListener("pointerdown", pointerFromEvent);
  window.addEventListener("resize", function () {
    if (!renderer) return;
    resize();
    draw();
  });

  document.addEventListener("portrait-entered", function () {
    if (!renderer) return;
    resize();
    draw();
  });

  if (window.ResizeObserver) {
    const observer = new ResizeObserver(function () {
      if (!renderer) return;
      resize();
      draw();
    });
    observer.observe(canvas);
  }

  const themeObserver = new MutationObserver(function () {
    if (!material) return;
    material.uniforms.uLight.value = isLight() ? 1 : 0;
    draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else if (mesh) start();
  });

  load();
})();
