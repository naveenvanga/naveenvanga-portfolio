(function () {
  "use strict";

  const decks = {
    digiscript: {
      theme: "digiscript",
      kicker: "Project demo · PowerPoint",
      title: "DigiScript",
      client: "TARLETON · TAMUCT · TAMIU · TAMUT · MONTCLAIR · TSU · OSU · LMU · ORU",
      slides: [
        {
          layout: "title",
          eyebrow: "Higher education · Transcript AI",
          heading: "DigiScript",
          sub: "Automate student transcript data transfer to SIS for faster, accurate admissions processing.",
          chips: ["React.js", "Tailwind CSS", "Bootstrap 5", "WCAG 2.1"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "Teal academic interface",
          sub: "DigiScript uses a teal identity, clean admission screens, and dashboard views for transcript evaluation.",
          points: ["Transcript upload and mapping", "Evaluation dashboards", "Enrollment workflow screens", "Notifications and data tables"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Evaluation workspace",
          ui: "digiscript"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Responsive frontend for AI/ML transcript work",
          points: ["REST API integration for processing flows", "Chart.js and DataTables dashboards", "WCAG 2.1 accessibility practices", "Backend collaboration on integration and testing"]
        }
      ]
    },
    "campus-ai": {
      theme: "campus",
      kicker: "Project demo · PowerPoint",
      title: "CampusIQ AI",
      client: "CampusIQ AI · React frontend",
      slides: [
        {
          layout: "title",
          eyebrow: "Campus assistant",
          heading: "CampusIQ AI",
          sub: "Your personal campus AI. Ask anything. Plan better. Smarter student life starts here.",
          chips: ["React.js", "Python backend support"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "Soft campus blues",
          sub: "CampusIQ uses light blue surfaces, a circular AI mark, and mobile student dashboards.",
          points: ["Personal campus assistant", "Admissions dashboard", "Application history", "Responsive React screens"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Student campus home",
          ui: "campus"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Frontend coordinated with Python services",
          points: ["React frontend development", "Application integration with Python backend developers", "Responsive delivery across devices"]
        }
      ]
    },
    "advisor-ai": {
      theme: "advisor",
      kicker: "Project demo · PowerPoint",
      title: "Advisor AI",
      client: "Texas A&M University, Texas, USA",
      slides: [
        {
          layout: "title",
          eyebrow: "Student advising chatbot",
          heading: "Advisor AI Assistant",
          sub: "Personalized academic guidance for Texas A&M students, with login, MFA, and advising chat.",
          chips: ["React.js", "Context API", "Axios", "Python Flask"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "Maroon advising experience",
          sub: "Advisor AI uses deep maroon surfaces, a robot assistant mark, and academic prompt chips.",
          points: ["Microsoft login and MFA", "Advising conversation", "Course registration prompts", "Reusable chatbot components"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Advising chat",
          ui: "advisor"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "React chatbot with Flask APIs",
          points: ["Hooks and Context API state", "React Router screens", "Axios REST integration", "React.memo and lazy loading"]
        }
      ]
    },
    "vector-docs": {
      theme: "vector",
      kicker: "Project demo · PowerPoint",
      title: "Vector Docs 360",
      client: "College of Southern Nevada · Oklahoma State University",
      slides: [
        {
          layout: "title",
          eyebrow: "Mobile form builder",
          heading: "Vector Docs 360",
          sub: "Build, publish, and manage dynamic forms, surveys, approvals, and e-signatures.",
          chips: ["UI/UX", "Mobile-first", "Forms"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "Navy glass login and form workspace",
          sub: "Vector Docs uses a dark glass login, red folder mark, and Microsoft sign-in for campus users.",
          points: ["Drag-and-drop form builder", "Surveys and approvals", "E-signature flows", "Mobile-first templates"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Form builder canvas",
          ui: "vector"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Non-technical form creation",
          points: ["Touch-ready builder design", "Validation and conditional logic", "Audit trails in mobile workflows", "HR, Finance, and Admissions prototyping"]
        }
      ]
    },
    oaap: {
      theme: "oaap",
      kicker: "Project demo · PowerPoint",
      title: "OAAP",
      client: "State Board for Community & Technical Colleges, Washington, USA",
      slides: [
        {
          layout: "title",
          eyebrow: "Admissions portal",
          heading: "Online Admission Application Portal",
          sub: "Multi-college admissions for students, admins, and super admins.",
          chips: ["React.js", "Node.js", "REST APIs", "WCAG 2.1"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "SBCTC navy and starburst identity",
          sub: "OAAP uses the Community and Technical Colleges Washington State Board mark and a navy sign-in action.",
          points: ["Student application submission", "Admin review", "Super Admin content management", "Accessible form flows"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Applicant sign-in",
          ui: "oaap"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Frontend lead for multi-role admissions",
          points: ["Responsive React interfaces", "Node.js and REST API collaboration", "Cross-browser and device testing", "Client appreciation for SBCTC delivery"]
        }
      ]
    },
    "ktech-internal": {
      theme: "ktech",
      kicker: "Project demo · PowerPoint",
      title: "KTech Internal",
      client: "KTech Products · Website, HR Admin, Onboarding",
      slides: [
        {
          layout: "title",
          eyebrow: "Internal operations",
          heading: "KTech Internal Projects",
          sub: "Company website, HR and administrative management modules, and employee onboarding.",
          chips: ["Website", "HR and admin", "Onboarding"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "Red K and blue TECH identity",
          sub: "KTech Products branding uses a red K mark with blue supporting type, applied across internal screens.",
          points: ["Internal company website", "HR management modules", "Administrative management modules", "Onboarding flow"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Internal workspace",
          ui: "ktech"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Usable internal operations",
          points: ["Website experience and interface delivery", "People and admin workflows", "New-employee onboarding screens"]
        }
      ]
    },
    "ap-automation": {
      theme: "ap",
      kicker: "Project demo · PowerPoint",
      title: "AP Automation",
      client: "Essen · ACE Parking · PHI",
      slides: [
        {
          layout: "title",
          eyebrow: "Accounts payable portals",
          heading: "AP Automation",
          sub: "Frontend support for Essen, ACE Parking, and PHI automation portals.",
          chips: ["UI enhancements", "Usability", "Issue resolution"]
        },
        {
          layout: "split",
          eyebrow: "Client theme",
          heading: "ACE blue automation identity",
          sub: "The AP work follows ACE blue branding, dashboard cards, and automation portal layouts, with Essen and PHI support in the same delivery.",
          points: ["Essen AP Automation Portal", "ACE Parking AP Automation Portal", "PHI AP Automation Portal"]
        },
        {
          layout: "ui",
          eyebrow: "Demo screen",
          heading: "Automation dashboard",
          ui: "ap"
        },
        {
          layout: "split",
          eyebrow: "Delivery",
          heading: "Portal support and interface improvements",
          points: ["UI enhancements", "Usability improvements", "Troubleshooting for automation workflows"]
        }
      ]
    }
  };

  const uiTemplates = {
    digiscript: `
      <div class="ppt-ui ppt-ui-digiscript">
        <div class="ppt-ui-bar"><span></span><span></span><span></span><strong>DigiScript Evaluation</strong></div>
        <div class="ppt-ui-body">
          <aside><b>Queue</b><i>TARLETON</i><i>OSU-OKC</i><i>LMU</i></aside>
          <div>
            <div class="ppt-metrics"><em>Mapped</em><em>Review</em><em>Ready</em></div>
            <div class="ppt-table"><span>Student transcript</span><span>SIS match</span><span>Status</span></div>
            <div class="ppt-table"><span>A. Cole</span><span>98%</span><span>Clear</span></div>
            <div class="ppt-table"><span>J. Patel</span><span>91%</span><span>Review</span></div>
          </div>
        </div>
      </div>`,
    campus: `
      <div class="ppt-ui ppt-ui-campus">
        <div class="ppt-phone">
          <small>Good Morning</small>
          <strong>How can I help you today?</strong>
          <div class="ppt-orb"></div>
          <div class="ppt-chips"><b>Explore Colleges</b><b>Study Assistant</b></div>
        </div>
        <div class="ppt-phone">
          <small>Admissions</small>
          <strong>Activity Overview</strong>
          <div class="ppt-ring">55%</div>
          <div class="ppt-list"><i></i><i></i><i></i></div>
        </div>
      </div>`,
    advisor: `
      <div class="ppt-ui ppt-ui-advisor">
        <div class="ppt-chat">
          <header>Advisor AI Assistant</header>
          <p class="bot">Hey there. I can help with advising, courses, and registration.</p>
          <p class="user">Show my class schedule</p>
          <div class="ppt-chips"><b>Course Registration</b><b>CRN Number</b><b>Advising</b></div>
        </div>
      </div>`,
    vector: `
      <div class="ppt-ui ppt-ui-vector">
        <div class="ppt-ui-bar"><span></span><span></span><span></span><strong>Vector Docs 360</strong></div>
        <div class="ppt-form-canvas">
          <label>Full name</label><div></div>
          <label>Email</label><div></div>
          <label>Upload document</label><div class="tall"></div>
          <button type="button">Publish form</button>
        </div>
      </div>`,
    oaap: `
      <div class="ppt-ui ppt-ui-oaap">
        <div class="ppt-login-card">
          <div class="ppt-star"></div>
          <strong>Community and Technical Colleges</strong>
          <small>Washington State Board</small>
          <label>Username</label>
          <div></div>
          <button type="button">Sign In</button>
        </div>
      </div>`,
    ktech: `
      <div class="ppt-ui ppt-ui-ktech">
        <div class="ppt-ktech-head"><b>K</b><span>Tech Products · Internal</span></div>
        <div class="ppt-ktech-grid">
          <article><strong>Website</strong><small>Company pages</small></article>
          <article><strong>HR &amp; Admin</strong><small>People modules</small></article>
          <article><strong>Onboarding</strong><small>New hire flow</small></article>
        </div>
      </div>`,
    ap: `
      <div class="ppt-ui ppt-ui-ap">
        <div class="ppt-ace"><b>ACE</b><span>Automation Accelerated</span></div>
        <div class="ppt-metrics"><em>Essen</em><em>ACE Parking</em><em>PHI</em></div>
        <div class="ppt-table"><span>Invoice queue</span><span>Portal</span><span>Status</span></div>
        <div class="ppt-table"><span>INV-2041</span><span>ACE Parking</span><span>In review</span></div>
        <div class="ppt-table"><span>INV-1188</span><span>PHI</span><span>Ready</span></div>
      </div>`
  };

  function slideMarkup(slide, index, total, deck) {
    const chips = (slide.chips || []).map((item) => `<li>${item}</li>`).join("");
    const points = (slide.points || []).map((item) => `<li>${item}</li>`).join("");
    let body = "";

    if (slide.layout === "title") {
      body = `
        <p class="ppt-eyebrow">${slide.eyebrow}</p>
        <h3>${slide.heading}</h3>
        <p class="ppt-sub">${slide.sub}</p>
        <ul class="ppt-chip-row">${chips}</ul>`;
    } else if (slide.layout === "ui") {
      body = `
        <p class="ppt-eyebrow">${slide.eyebrow}</p>
        <h3>${slide.heading}</h3>
        ${uiTemplates[slide.ui] || ""}`;
    } else {
      body = `
        <p class="ppt-eyebrow">${slide.eyebrow}</p>
        <h3>${slide.heading}</h3>
        ${slide.sub ? `<p class="ppt-sub">${slide.sub}</p>` : ""}
        <ul class="ppt-points">${points}</ul>`;
    }

    return `
      <article class="ppt-slide${index === 0 ? " is-active" : ""}" data-slide="${index}" aria-hidden="${index === 0 ? "false" : "true"}">
        <div class="ppt-slide-top">
          <span>${deck.title}</span>
          <span>${index + 1} / ${total}</span>
        </div>
        <div class="ppt-slide-body">${body}</div>
        <div class="ppt-slide-foot"><span>${deck.client}</span><span>Naveen Vanga</span></div>
      </article>`;
  }

  function renderDeck(root) {
    const key = root.getAttribute("data-ppt-deck");
    const deck = decks[key];
    if (!deck) return;

    root.id = "ppt-demo";
    root.classList.add("ppt-demo", "ppt-theme-" + deck.theme);
    root.innerHTML = `
      <div class="ppt-demo-head">
        <div class="ppt-demo-copy">
          <p class="ppt-kicker">${deck.kicker}</p>
          <h2>${deck.title} demo slides</h2>
          <p class="ppt-client">${deck.client}</p>
        </div>
        <div class="ppt-controls">
          <button type="button" class="ppt-prev" aria-label="Previous slide">Prev</button>
          <button type="button" class="ppt-next" aria-label="Next slide">Next</button>
        </div>
      </div>
      <div class="ppt-stage" tabindex="0">
        ${deck.slides.map((slide, index) => slideMarkup(slide, index, deck.slides.length, deck)).join("")}
      </div>
      <div class="ppt-thumbs" role="tablist" aria-label="${deck.title} slides">
        ${deck.slides.map((slide, index) => `<button type="button" class="ppt-thumb${index === 0 ? " is-active" : ""}" data-goto="${index}">${index + 1}</button>`).join("")}
      </div>`;

    let current = 0;
    const slides = Array.from(root.querySelectorAll(".ppt-slide"));
    const thumbs = Array.from(root.querySelectorAll(".ppt-thumb"));

    function show(next) {
      current = (next + slides.length) % slides.length;
      slides.forEach((slide, index) => {
        const active = index === current;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
      thumbs.forEach((thumb, index) => thumb.classList.toggle("is-active", index === current));
    }

    root.querySelector(".ppt-prev").addEventListener("click", () => show(current - 1));
    root.querySelector(".ppt-next").addEventListener("click", () => show(current + 1));
    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => show(Number(thumb.getAttribute("data-goto"))));
    });
    root.querySelector(".ppt-stage").addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") show(current + 1);
      if (event.key === "ArrowLeft") show(current - 1);
    });
  }

  document.querySelectorAll("[data-ppt-deck]").forEach(renderDeck);
})();
