(function () {
  "use strict";

  const panel = document.getElementById("cmd-panel");
  if (!panel) return;

  const body = panel.querySelector(".cmd-body");
  const output = panel.querySelector(".cmd-body code");
  const soundButton = panel.querySelector(".cmd-sound");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const storageKey = "naveen-cmd-sound-v2";
  const steps = [
    { cmd: "name", out: "Naveen Vanga" },
    { cmd: "role", out: "Senior Frontend Developer · UI/UX Specialist" },
    { cmd: "experience", out: "8+ years of enterprise delivery" },
    { cmd: "about", out: "Senior Frontend Developer and UI/UX specialist with more than eight years of experience." },
    { cmd: "status", out: "Available for work · Hyderabad, India" },
    { cmd: "stacks", out: "React.js, JavaScript, Node.js, Python Flask, REST APIs, WCAG 2.1, Vulnerability" },
    { cmd: "feedback", out: "Client Appreciation for SBCTC and DigiScript" },
    { cmd: "contact", out: "naveen8657@gmail.com · 9959559855 · Hyderabad, India" }
  ];

  let soundOn = false;
  try {
    soundOn = localStorage.getItem(storageKey) === "on";
  } catch (error) {}

  let audioCtx = null;
  let cancelled = false;

  function syncSoundButton() {
    if (!soundButton) return;
    soundButton.setAttribute("aria-pressed", soundOn ? "true" : "false");
    soundButton.setAttribute("aria-label", soundOn ? "Disable command sound" : "Enable command sound");
    const icon = soundButton.querySelector(".cmd-sound-icon");
    const label = soundButton.querySelector(".cmd-sound-label");
    if (icon) {
      icon.setAttribute("data-icon", soundOn ? "volume-2" : "volume-x");
      if (window.hydrateIcons) window.hydrateIcons(soundButton);
    }
    if (label) label.textContent = soundOn ? "Sound on" : "Sound off";
  }

  function ensureAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
    return audioCtx;
  }

  function playTone(kind, char) {
    if (!soundOn || reduceMotion) return;
    const ctx = ensureAudio();
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const isEnter = kind === "enter";
    const isSpace = char === " ";
    const duration = isEnter ? 0.1 : isSpace ? 0.075 : 0.055;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const fade = Math.pow(1 - i / bufferSize, 3.2);
      data[i] = (Math.random() * 2 - 1) * fade;
    }

    const click = ctx.createBufferSource();
    click.buffer = buffer;
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "bandpass";
    clickFilter.frequency.value = isEnter ? 780 + Math.random() * 70 : 1900 + Math.random() * 900;
    clickFilter.Q.value = isEnter ? 0.9 : 1.15;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(isEnter ? 0.28 : 0.2, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    click.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now);

    const thock = ctx.createOscillator();
    thock.type = "triangle";
    thock.frequency.setValueAtTime(isEnter ? 148 : 196 + Math.random() * 28, now);
    thock.frequency.exponentialRampToValueAtTime(isEnter ? 92 : 128, now + duration);
    const thockGain = ctx.createGain();
    thockGain.gain.setValueAtTime(isEnter ? 0.09 : 0.055, now);
    thockGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    thock.connect(thockGain);
    thockGain.connect(ctx.destination);
    thock.start(now);
    thock.stop(now + duration);
  }

  function followOutput() {
    if (body) body.scrollTop = body.scrollHeight;
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  function caret() {
    return '<span class="cmd-caret" aria-hidden="true"></span>';
  }

  function renderStatic() {
    output.innerHTML = steps.map(function (step) {
      return '<span class="cmd-prompt">C:\\naveen&gt;</span> ' + step.cmd + "\n" + step.out + "\n";
    }).join("\n") + caret();
    if (body) body.scrollTop = 0;
  }

  async function typeText(text, className) {
    for (let i = 0; i < text.length; i += 1) {
      if (cancelled) return;
      const char = text.charAt(i);
      output.insertAdjacentHTML("beforeend", className ? '<span class="' + className + '">' + char + "</span>" : char);
      playTone("type", char);
      followOutput();
      const pause = char === " " ? 128 : 96 + Math.floor(Math.random() * 28);
      await wait(reduceMotion ? 0 : pause);
    }
  }

  async function run() {
    if (!output) return;
    if (reduceMotion) {
      renderStatic();
      return;
    }
    output.innerHTML = "";
    await wait(350);
    for (let i = 0; i < steps.length; i += 1) {
      if (cancelled) return;
      output.insertAdjacentHTML("beforeend", '<span class="cmd-prompt">C:\\naveen&gt;</span> ');
      followOutput();
      await typeText(steps[i].cmd);
      output.insertAdjacentHTML("beforeend", "\n");
      playTone("enter");
      followOutput();
      await wait(280);
      await typeText(steps[i].out);
      output.insertAdjacentHTML("beforeend", "\n\n");
      followOutput();
      await wait(520);
    }
    output.insertAdjacentHTML("beforeend", caret());
    followOutput();
  }

  if (soundButton) {
    soundButton.addEventListener("click", function () {
      soundOn = !soundOn;
      try {
        localStorage.setItem(storageKey, soundOn ? "on" : "off");
      } catch (error) {}
      syncSoundButton();
      if (soundOn) {
        ensureAudio();
        playTone("type");
      }
    });
  }

  document.addEventListener("pointerdown", function unlock() {
    ensureAudio();
  }, { once: true });

  syncSoundButton();
  run();
})();
