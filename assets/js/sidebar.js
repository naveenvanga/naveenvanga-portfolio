(function () {
  "use strict";

  const mount = document.getElementById("site-sidebar-root");
  if (!mount) return;

  const path = window.location.pathname.replace(/\\/g, "/");
  const isHome = /(?:^|\/)index\.html$/i.test(path) || /\/$/.test(path);
  const isPortfolio = /portfolio-details-/i.test(path);
  const prefix = isHome ? "" : "index.html";
  const svg = window.iconSvg || function () { return ""; };

  const links = [
    { href: prefix + "#hero", icon: "house", label: "Home", key: "hero" },
    { href: prefix + "#about", icon: "user", label: "About", key: "about" },
    { href: prefix + "#skills", icon: "chart-column", label: "Skills", key: "skills" },
    { href: prefix + "#experience", icon: "briefcase", label: "Experience", key: "experience" },
    { href: prefix + "#portfolio", icon: "images", label: "Portfolio", key: "portfolio" },
    { href: prefix + "#contact", icon: "mail", label: "Contact", key: "contact" }
  ];

  const navItems = links.map((link) => {
    const active = (!isHome && isPortfolio && link.key === "portfolio") ||
      (isHome && ((link.key === "hero" && (!window.location.hash || window.location.hash === "#hero")) ||
        window.location.hash === "#" + link.key));
    return `<li><a href="${link.href}" class="${active ? "active" : ""}"><span class="navicon">${svg(link.icon)}</span><span class="navlabel">${link.label}</span></a></li>`;
  }).join("");

  mount.outerHTML = `
  <header id="header" class="header dark-background d-flex flex-column justify-content-center">
    <button type="button" class="header-toggle d-xl-none" aria-label="Open menu">${svg("menu")}</button>
    <div class="header-container d-flex flex-column align-items-start">
      <div class="sidebar-head">
        <a href="index.html" class="site-logo" aria-label="Naveen Vanga Home">
          <span class="badge-logo"><img src="assets/img/profile.jpg" alt="Naveen Vanga" class="img-fluid logo-img"></span>
        </a>
        <button class="theme-toggle" type="button" aria-pressed="false" aria-label="Switch to light theme">
          <span class="theme-toggle-icon" aria-hidden="true">${svg("sun")}</span>
          <span class="theme-toggle-label">Light theme</span>
        </button>
      </div>
      <nav id="navmenu" class="navmenu" aria-label="Primary">
        <ul>${navItems}</ul>
      </nav>
      <div class="social-links text-center">
        <a href="mailto:naveen8657@gmail.com" class="gmail" aria-label="Email">${svg("mail")}</a>
        <a href="https://wa.me/919959559855?text=Hello%21%20I%27d%20like%20to%20discuss%20frontend%20and%20UI%2FUX%20work.%20This%20is%20a%20message%20from%20your%20portfolio%20site." target="_blank" rel="noopener" class="whatsapp" aria-label="WhatsApp">${svg("whatsapp")}</a>
        <a href="https://www.facebook.com/vanganaveen" target="_blank" rel="noopener" class="facebook" aria-label="Facebook">${svg("facebook")}</a>
        <a href="https://www.instagram.com/iam_naveenvanga/" target="_blank" rel="noopener" class="instagram" aria-label="Instagram">${svg("instagram")}</a>
        <a href="https://www.linkedin.com/in/naveen-vanga-4bb7a7104/" target="_blank" rel="noopener" class="linkedin" aria-label="LinkedIn">${svg("linkedin")}</a>
      </div>
    </div>
  </header>`;

  const mobileSidebar = window.matchMedia("(max-width: 1199px)");

  function placeThemeToggle() {
    const button = document.querySelector(".theme-toggle");
    const head = document.querySelector(".sidebar-head");
    if (!button || !head) return;
    if (mobileSidebar.matches) {
      document.body.appendChild(button);
    } else if (button.parentElement !== head) {
      head.appendChild(button);
    }
  }

  placeThemeToggle();
  if (mobileSidebar.addEventListener) {
    mobileSidebar.addEventListener("change", placeThemeToggle);
  } else {
    mobileSidebar.addListener(placeThemeToggle);
  }
})();
