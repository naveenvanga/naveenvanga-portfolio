(function () {
  "use strict";

  const storageKey = "naveen-theme";
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function currentTheme() {
    return root.classList.contains("light-theme") ? "light" : "dark";
  }

  function syncToggle() {
    const button = document.querySelector(".theme-toggle");
    if (!button) return;
    const light = currentTheme() === "light";
    button.setAttribute("aria-pressed", light ? "true" : "false");
    button.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    const icon = button.querySelector(".theme-toggle-icon");
    const label = button.querySelector(".theme-toggle-label");
    if (icon && window.iconSvg) icon.innerHTML = window.iconSvg(light ? "moon" : "sun");
    if (label) label.textContent = light ? "Dark theme" : "Light theme";
  }

  function applyTheme(theme) {
    root.classList.toggle("light-theme", theme === "light");
    try {
      localStorage.setItem(storageKey, theme === "light" ? "light" : "dark");
    } catch (error) {}
    syncToggle();
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
  }

  function ensureOverlay() {
    let overlay = document.querySelector(".theme-liquid");
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "theme-liquid";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = "<span></span>";
    document.body.appendChild(overlay);
    return overlay;
  }

  let animating = false;

  function revealRadius(x, y) {
    return Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
  }

  function transitionTo(theme, origin) {
    if (reduceMotion) {
      applyTheme(theme);
      return;
    }
    if (animating) return;
    animating = true;
    const overlay = ensureOverlay();
    const x = origin ? origin.x : window.innerWidth * 0.12;
    const y = origin ? origin.y : 80;
    const size = Math.ceil(revealRadius(x, y) * 2);
    overlay.style.setProperty("--reveal-x", x + "px");
    overlay.style.setProperty("--reveal-y", y + "px");
    overlay.style.setProperty("--reveal-size", size + "px");
    overlay.style.setProperty("--reveal-color", theme === "light" ? "#f3f8fc" : "#041526");
    overlay.classList.remove("is-active", "is-settling");
    void overlay.offsetWidth;
    overlay.classList.add("is-active");
    window.setTimeout(() => applyTheme(theme), 680);
    window.setTimeout(() => {
      overlay.classList.add("is-settling");
      overlay.classList.remove("is-active");
    }, 720);
    window.setTimeout(() => {
      overlay.classList.remove("is-active", "is-settling");
      animating = false;
    }, 1080);
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest(".theme-toggle");
    if (!button) return;
    const next = currentTheme() === "light" ? "dark" : "light";
    const rect = button.getBoundingClientRect();
    transitionTo(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  });

  try {
    if (localStorage.getItem(storageKey) !== "light") localStorage.setItem(storageKey, "dark");
  } catch (error) {}

  syncToggle();
})();
