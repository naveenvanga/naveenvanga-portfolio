(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const canvas = document.getElementById("liquid-canvas");
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorRing = document.querySelector(".cursor-ring");

  if (!finePointer || reduceMotion) {
    document.body.classList.add("native-cursor");
  }

  function startLenis() {
    if (reduceMotion || typeof Lenis === "undefined") return null;
    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      touchMultiplier: 1.1
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        const hash = link.getAttribute("href");
        if (!hash || hash === "#") return;
        const target = document.querySelector(hash);
        if (!target) return;
        event.preventDefault();
        history.replaceState(null, "", hash);
        lenis.scrollTo(target, { offset: -20 });
      });
    });

    return lenis;
  }

  function startLiquidCanvas() {
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext("2d");
    const pointer = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.35 };
    const follow = { x: pointer.x, y: pointer.y };
    const blobs = [
      { x: 0.22, y: 0.28, r: 220, c: "rgba(29,78,216,0.55)", dx: 0.00018, dy: 0.00012 },
      { x: 0.78, y: 0.22, r: 260, c: "rgba(14,165,233,0.38)", dx: 0.00014, dy: 0.0002 },
      { x: 0.62, y: 0.74, r: 240, c: "rgba(20,184,166,0.32)", dx: 0.00016, dy: 0.00011 }
    ];

    window.addEventListener("themechange", (event) => {
      const light = event.detail && event.detail.theme === "light";
      blobs[0].c = light ? "rgba(29,78,216,0.28)" : "rgba(29,78,216,0.55)";
      blobs[1].c = light ? "rgba(14,165,233,0.22)" : "rgba(14,165,233,0.38)";
      blobs[2].c = light ? "rgba(20,184,166,0.18)" : "rgba(20,184,166,0.32)";
    });
    if (document.documentElement.classList.contains("light-theme")) {
      blobs[0].c = "rgba(29,78,216,0.28)";
      blobs[1].c = "rgba(14,165,233,0.22)";
      blobs[2].c = "rgba(20,184,166,0.18)";
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawBlob(x, y, radius, color) {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "rgba(4,21,38,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    function frame(time) {
      follow.x += (pointer.x - follow.x) * 0.06;
      follow.y += (pointer.y - follow.y) * 0.06;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalCompositeOperation = "lighter";
      blobs.forEach((blob, index) => {
        const x = blob.x * window.innerWidth + Math.sin(time * blob.dx + index) * 70;
        const y = blob.y * window.innerHeight + Math.cos(time * blob.dy + index) * 54;
        drawBlob(x, y, blob.r, blob.c);
      });
      drawBlob(follow.x, follow.y, 180, "rgba(29,78,216,0.22)");
      requestAnimationFrame(frame);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });
    resize();
    requestAnimationFrame(frame);
  }

  function startCursor() {
    if (!finePointer || reduceMotion || !cursorDot || !cursorRing || !window.gsap) return;
    if (!cursorRing.querySelector(".cursor-nv")) {
      cursorRing.insertAdjacentHTML("afterbegin", `<span class="cursor-nv" aria-hidden="true">NV</span>`);
    }
    cursorRing.insertAdjacentHTML("beforeend", `
      <span class="cursor-glyph" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M4 20l3.2-.7L19 7.5 16.5 5 4.7 16.8 4 20z" fill="#ffd7a1" stroke="#fff" stroke-width="1.2"/>
          <path d="M15.2 6.3l2.5 2.5" stroke="#8b5a2b" stroke-width="1.2"/>
          <path d="M4.2 19.6l2.2-0.4" stroke="#c88962" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
      </span>
      <span class="cursor-code-mark" aria-hidden="true">&lt;/&gt;</span>
      <span class="cursor-text-mark" aria-hidden="true"></span>
    `);
    gsap.set([cursorDot, cursorRing], { xPercent: -50, yPercent: -50 });
    const dotX = gsap.quickTo(cursorDot, "x", { duration: 0.12, ease: "power3.out" });
    const dotY = gsap.quickTo(cursorDot, "y", { duration: 0.12, ease: "power3.out" });
    const ringX = gsap.quickTo(cursorRing, "x", { duration: 0.28, ease: "power3.out" });
    const ringY = gsap.quickTo(cursorRing, "y", { duration: 0.28, ease: "power3.out" });

    const setCursorMode = (target) => {
      document.body.classList.remove("cursor-pencil", "cursor-code", "cursor-text");
      if (!target || !(target instanceof Element)) return;
      if (target.closest("input, textarea")) {
        document.body.classList.add("cursor-text");
        return;
      }
      if (target.closest("[data-cursor='pencil'], .project-media, .portfolio-details-slider, .about .detail-item")) {
        document.body.classList.add("cursor-pencil");
        return;
      }
      if (target.closest("[data-cursor='code'], #skills .skill-card, #experience .experience-card, #career-walk")) {
        document.body.classList.add("cursor-code");
      }
    };

    window.addEventListener("pointermove", (event) => {
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);
      setCursorMode(event.target);
    });

    document.querySelectorAll("a, button, .isotope-filters li, .header-toggle, input, textarea, .walk-step").forEach((el) => {
      el.addEventListener("pointerenter", () => cursorRing.classList.add("is-hover"));
      el.addEventListener("pointerleave", () => cursorRing.classList.remove("is-hover"));
    });
  }

  function magneticButtons() {
    if (!finePointer || reduceMotion || !window.gsap) return;
    document.querySelectorAll(".btn, .header-toggle, .portfolio-links a").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        gsap.to(el, { x: x * 0.22, y: y * 0.22, duration: 0.3, ease: "power3.out" });
      });
      el.addEventListener("pointerleave", () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  function splitHeroTitle() {
    const title = document.querySelector(".hero-text h1");
    if (!title || title.dataset.split === "true") return;
    if (title.classList.contains("code-title")) return;
    const name = title.classList.contains("sketch-title") ? title.querySelector(".sketch-name") : title;
    if (!name) return;
    const text = name.textContent.trim();
    title.dataset.split = "true";
    title.setAttribute("aria-label", text);
    name.innerHTML = text.split(/(\s+)/).map((part) => {
      if (/^\s+$/.test(part)) return " ";
      const chars = Array.from(part).map((char) => `<span class="char" aria-hidden="true">${char}</span>`).join("");
      return `<span class="word">${chars}</span>`;
    }).join("");
  }

  function splitHeroDescription() {
    const description = document.querySelector(".hero-text .description");
    if (!description || description.dataset.split === "true") return;
    const text = description.textContent.trim().replace(/\s+/g, " ");
    description.dataset.split = "true";
    description.innerHTML = text.split(/(\s+)/).map((part) => {
      if (/^\s+$/.test(part)) return " ";
      return `<span class="word">${part}</span>`;
    }).join("");
  }

  let roleTickerStarted = false;

  function startRoleTicker() {
    const role = document.querySelector(".hero-role .typed-role");
    if (roleTickerStarted || !role || typeof Typed === "undefined") return;
    roleTickerStarted = true;
    new Typed(role, {
      strings: ["Senior Frontend Developer", "React.js Specialist", "Python Flask Integrator", "UI/UX Practitioner", "Accessible Product Architect"],
      loop: true,
      typeSpeed: 55,
      backSpeed: 28,
      backDelay: 1600
    });
  }

  function startMotion() {
    if (!window.gsap) {
      document.documentElement.classList.remove("hero-text-wait");
      startRoleTicker();
      return;
    }
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    splitHeroTitle();
    splitHeroDescription();

    if (!reduceMotion) {
      const intro = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: startRoleTicker
      });
      const handedOff = document.documentElement.classList.contains("portrait-entered");
      const heroButtons = gsap.utils.toArray(".hero-actions .btn");
      gsap.set(heroButtons, { transition: "none" });
      if (!handedOff) {
        intro.from(".header .header-container", { x: -40, opacity: 0, duration: 0.8 });
      }
      intro.from(".hero_title-tag", { y: 22, opacity: 0, duration: 0.55 })
        .from(".hero-text h1 .char", { y: 34, opacity: 0, stagger: 0.032, duration: 0.48 }, "-=0.12")
        .from(".hero-text h1.sketch-title .sketch-stroke", { y: 10, opacity: 0, duration: 0.45 }, "-=0.18")
        .from(".hero-role", { y: 18, opacity: 0, duration: 0.45 }, "-=0.12")
        .from(".hero-text .description .word", { y: 14, opacity: 0, stagger: 0.014, duration: 0.34 }, "-=0.08")
        .fromTo(heroButtons, { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.42, clearProps: "transform,opacity,y,transition" }, "-=0.12");
      if (!handedOff) {
        intro.from(".liquid-portrait", { scale: 0.86, opacity: 0, duration: 0.9 }, "-=0.6");
      }
      intro.from(".hero-chip", { y: 10, opacity: 0, duration: 0.4 }, "-=0.2")
        .from(".skill-marquee, .cmd-panel", { opacity: 0, y: 16, duration: 0.5, stagger: 0.08 }, "-=0.18");
      document.documentElement.classList.remove("hero-text-wait");
    } else {
      document.documentElement.classList.remove("hero-text-wait");
      startRoleTicker();
    }

    if (window.ScrollTrigger && !reduceMotion) {
      gsap.utils.toArray(".section:not(#hero), .experience-card, .skills-category, .portfolio-item, .awards-wrap, .contact-form, .career-walk").forEach((el) => {
        gsap.from(el, {
          y: 48,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            toggleActions: "play none none none"
          }
        });
      });

      gsap.utils.toArray(".stat-number").forEach((el) => {
        const raw = el.textContent.trim();
        const numeric = parseInt(raw, 10);
        if (Number.isNaN(numeric)) return;
        const suffix = raw.replace(String(numeric), "");
        const counter = { value: 0 };
        gsap.to(counter, {
          value: numeric,
          duration: 1.4,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 90%" },
          onUpdate: () => {
            el.textContent = Math.round(counter.value) + suffix;
          }
        });
      });
    }
  }

  function startTilt() {
    if (!finePointer || reduceMotion) return;
    document.querySelectorAll(".portfolio-wrap").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * 10;
        const rotateX = (0.5 - y) * 10;
        card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
      });
    });
  }

  const walkCopy = [
    {
      year: "February 2018 – 2022",
      title: "Kastech · Senior UX Designer & UI Developer",
      text: "Designed and engineered responsive web interfaces, translating stakeholder requirements into accessible, user-centred digital experiences."
    },
    {
      year: "OAAP · SBCTC",
      title: "Online Admission Application Portal",
      text: "Directed frontend development for a multi-college admissions portal supporting Student, Admin, and Super Admin modules."
    },
    {
      year: "August 2022 – December 2026",
      title: "KTech Products · Senior UX Designer & UI Developer",
      text: "Engineered responsive React interfaces, collaborated on REST API integration, accessibility, and performance, and delivered internal website, HR admin, and onboarding projects."
    },
    {
      year: "DigiScript",
      title: "AI-powered Transcript Processing",
      text: "Engineered responsive interfaces for transcript processing, evaluation, and enrolment, including dashboards, data tables, charts, and WCAG 2.1 practices."
    },
    {
      year: "Python Flask",
      title: "CampusIQ AI and Advisor AI Chatbot",
      text: "Integrated Flask REST APIs with Axios for Advisor AI Chatbot, and coordinated with Python backend developers on CampusIQ AI."
    },
    {
      year: "Now",
      title: "Senior Frontend Developer · UI/UX",
      text: "More than eight years architecting enterprise web applications with React.js, JavaScript, Node.js, Python Flask, WCAG 2.1, and vulnerability review, based in Hyderabad."
    }
  ];

  function setWalkStep(index) {
    const steps = document.querySelectorAll(".walk-step");
    const caption = document.querySelector(".walk-caption");
    if (!steps.length || !caption) return;
    const safeIndex = Math.max(0, Math.min(index, steps.length - 1));
    steps.forEach((step, i) => step.classList.toggle("is-active", i === safeIndex));
    const copy = walkCopy[safeIndex];
    caption.querySelector(".walk-caption-year").textContent = copy.year;
    caption.querySelector("h4").textContent = copy.title;
    caption.querySelector("p").textContent = copy.text;
  }

  function alignWalkTrack() {
    const stage = document.querySelector(".walk-stage");
    const track = document.querySelector(".walk-track");
    const dots = [...document.querySelectorAll(".walk-dot")];
    if (!stage || !track || dots.length < 2) return;
    const stageBox = stage.getBoundingClientRect();
    const first = dots[0].getBoundingClientRect();
    const last = dots[dots.length - 1].getBoundingClientRect();
    const mobile = window.innerWidth < 992;
    if (mobile) {
      const top = first.top + first.height / 2 - stageBox.top;
      const bottom = stageBox.bottom - (last.top + last.height / 2);
      track.style.top = top + "px";
      track.style.height = Math.max(0, stageBox.height - top - bottom) + "px";
      track.style.left = first.left + first.width / 2 - stageBox.left - 2 + "px";
      track.style.right = "auto";
      track.style.right = "auto";
      track.style.bottom = "auto";
    } else {
      track.style.left = first.left + first.width / 2 - stageBox.left + "px";
      track.style.right = stageBox.right - (last.left + last.width / 2) + "px";
      track.style.top = first.top + first.height / 2 - stageBox.top - 2 + "px";
      track.style.height = "4px";
    }
  }

  let walkProgress = 0;

  function placeWalker(progress) {
    const stage = document.querySelector(".walk-stage");
    const walker = document.querySelector(".walk-naveen");
    const steps = [...document.querySelectorAll(".walk-step")];
    const dots = [...document.querySelectorAll(".walk-dot")];
    if (!stage || !walker || dots.length < 2) return;

    walkProgress = Math.max(0, Math.min(progress, 1));
    alignWalkTrack();

    const stageBox = stage.getBoundingClientRect();
    const centers = dots.map((dot) => {
      const box = dot.getBoundingClientRect();
      return {
        x: box.left + box.width / 2 - stageBox.left,
        y: box.top + box.height / 2 - stageBox.top
      };
    });
    const max = centers.length - 1;
    const exact = walkProgress * max;
    const index = Math.min(max - 1, Math.floor(exact));
    const t = exact - index;
    const from = centers[index];
    const to = centers[Math.min(max, index + 1)];
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const nearest = Math.round(exact);
    const settled = Math.abs(exact - nearest) < 0.08 || reduceMotion;

    walker.classList.toggle("is-sitting", settled);
    walker.classList.toggle("is-walking", !settled);
    walker.classList.toggle("shirt-red", exact >= 1.5);
    walker.classList.toggle("shirt-blue", exact < 1.5);

    const width = walker.offsetWidth;
    const height = walker.offsetHeight;
    if (window.gsap) {
      gsap.set(walker, {
        x: x - width / 2,
        y: y - height + 10
      });
    } else {
      walker.style.transform = `translate(${x - width / 2}px, ${y - height + 10}px)`;
    }
    setWalkStep(nearest);
  }

  function startCareerWalk() {
    const stage = document.querySelector(".walk-stage");
    const walker = document.querySelector(".walk-naveen");
    const steps = [...document.querySelectorAll(".walk-step")];
    if (!stage || !walker || !steps.length) return;

    let holdStep = false;
    window.addEventListener("resize", () => placeWalker(walkProgress));
    window.addEventListener("wheel", () => { holdStep = false; }, { passive: true });
    window.addEventListener("touchmove", () => { holdStep = false; }, { passive: true });

    steps.forEach((step, index) => {
      step.addEventListener("click", () => {
        holdStep = true;
        const target = index / (steps.length - 1);
        if (!window.gsap || reduceMotion) {
          placeWalker(target);
          return;
        }
        const state = { progress: walkProgress };
        gsap.to(state, {
          progress: target,
          duration: 0.7,
          ease: "power2.inOut",
          onUpdate: () => placeWalker(state.progress)
        });
      });
    });

    if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
      placeWalker(0);
      return;
    }

    placeWalker(0);
    ScrollTrigger.create({
      trigger: stage,
      start: "top 85%",
      end: "bottom 15%",
      scrub: 0.65,
      onUpdate: (self) => {
        if (!holdStep) placeWalker(self.progress);
      }
    });
    ScrollTrigger.refresh();
  }

  function startHomeMotion() {
    startMotion();
    startTilt();
    startCareerWalk();
  }

  window.addEventListener("load", () => {
    startLenis();
    startLiquidCanvas();
    startCursor();
    magneticButtons();
    if (
      document.documentElement.classList.contains("portrait-loading") ||
      document.documentElement.classList.contains("portrait-arriving")
    ) {
      document.documentElement.classList.add("hero-text-wait");
      document.addEventListener("portrait-entered", startHomeMotion, { once: true });
    } else {
      startHomeMotion();
    }
  });
})();
