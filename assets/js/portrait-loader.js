(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const portrait = document.querySelector(".liquid-portrait");
  const visual = document.querySelector(".hero-visual");
  const loader = document.getElementById("portrait-loader");
  const copy = document.getElementById("portrait-loader-copy");
  const AUTO_MS = 4200;

  if (reduceMotion || !root.classList.contains("portrait-loading") || !portrait || !visual || !loader) {
    root.classList.remove("portrait-loading", "portrait-ready", "portrait-arriving");
    if (loader) loader.remove();
    if (copy) copy.remove();
    return;
  }

  const slot = document.createElement("div");
  slot.className = "portrait-slot";
  slot.setAttribute("aria-hidden", "true");
  visual.insertBefore(slot, portrait);
  document.body.appendChild(portrait);

  let autoTimer = 0;
  let flying = false;
  let finished = false;

  function unpin() {
    portrait.classList.remove("is-flip");
    portrait.style.left = "";
    portrait.style.top = "";
    portrait.style.width = "";
    portrait.style.height = "";
    portrait.style.transform = "";
  }

  function revealHome() {
    document.body.classList.add("tech-orbit-on");
    root.classList.remove("portrait-loading");
    root.classList.add("portrait-arriving");
  }

  function finish() {
    if (finished) return;
    finished = true;
    window.clearTimeout(autoTimer);
    unpin();
    if (slot.parentNode) {
      visual.insertBefore(portrait, slot);
      slot.remove();
    } else if (portrait.parentNode !== visual) {
      visual.appendChild(portrait);
    }
    root.classList.remove("portrait-loading", "portrait-ready", "portrait-arriving");
    root.classList.add("portrait-entered");
    if (loader.parentNode) loader.remove();
    if (copy && copy.parentNode) copy.remove();
    document.dispatchEvent(new Event("portrait-entered"));
  }

  function flyHome() {
    if (flying || finished) return;
    flying = true;
    window.clearTimeout(autoTimer);

    const chrome = ".header";
    if (window.gsap) gsap.set(chrome, { opacity: 0 });

    if (!window.gsap || !window.Flip) {
      revealHome();
      finish();
      return;
    }

    gsap.registerPlugin(Flip);
    const state = Flip.getState(portrait);
    unpin();
    revealHome();
    if (slot.parentNode) slot.remove();
    visual.appendChild(portrait);

    Flip.from(state, {
      duration: 1.45,
      ease: "power3.inOut",
      absolute: true,
      scale: true,
      onComplete: finish
    });

    gsap.to(chrome, {
      opacity: 1,
      duration: 0.85,
      delay: 0.38,
      ease: "power2.out",
      clearProps: "opacity"
    });
  }

  function arm() {
    root.classList.add("portrait-ready");
    autoTimer = window.setTimeout(flyHome, AUTO_MS);
  }

  window.addEventListener("resize", function () {
    if (!root.classList.contains("portrait-loading") || flying) return;
    unpin();
  });

  if (document.querySelector(".particle-portrait.is-ready, .particle-portrait.is-fallback")) {
    arm();
  } else {
    const frame = document.querySelector(".particle-portrait");
    const ready = new MutationObserver(function () {
      if (!frame.classList.contains("is-ready") && !frame.classList.contains("is-fallback")) return;
      ready.disconnect();
      arm();
    });
    if (frame) ready.observe(frame, { attributes: true, attributeFilter: ["class"] });
    window.setTimeout(function () {
      if (!root.classList.contains("portrait-ready") && root.classList.contains("portrait-loading")) arm();
    }, 1400);
  }
})();
