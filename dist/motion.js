const preview = document.querySelector(".image-preview");
const buttons = document.querySelectorAll(".switch button");
const originalImage = preview.querySelector(".original");
const asciiImage = preview.querySelector(".ascii");
const water = preview.querySelector(".ascii-water");
const waterInk = water.getContext("2d");

function setView(view) {
  stopWaterRipple();
  preview.dataset.view = view;
  originalImage.setAttribute("aria-hidden", String(view !== "original"));
  asciiImage.setAttribute("aria-hidden", String(view !== "ascii"));

  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === view));
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => setView(button.dataset.mode));
}

const vector = document.querySelector("#vector");
const ink = vector.getContext("2d");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionToggle = document.querySelector(".motion-toggle");
const headline = document.querySelector(".cycle");
const headlineVerb = document.querySelector(".headline-verb");
const hero = document.querySelector(".hero");
const phone = document.querySelector(".phone");
const phoneBubble = phone.querySelector(".phone-bubble");
const phoneMessage = phoneBubble.querySelector(".phone-message");
const phoneStage = document.querySelector(".phone-stage");
const dock = document.querySelector(".section-dock");
const dockLinks = Array.from(dock.querySelectorAll("a"));
const sections = dockLinks.slice(1).map((link) => document.querySelector(link.hash));
const headlinePhrases = [
  ["I build", "web apps."],
  ["I ship", "AI tools."],
  ["I build", "workflows."],
  ["I ship", "visuals."],
  ["I build", "APIs."],
  ["I ship", "demos."],
  ["I build", "local AI."],
  ["I ship", "projects."]
];
const scrambleLetters = "01#<>[]";
const phoneMessages = [
  phoneMessage.textContent,
  "I named a project Singularity. Very modest of me.",
  "My love language is a passing build.",
  "NodeFlow is organized. Please don’t look at my browser tabs.",
  "I turned photos into 1s and 0s. They took it surprisingly well.",
  "I built an AI career coach. Now it’s my turn to take its advice.",
  "My AI runs locally. It has no commute and still complains.",
  "I solved 200+ DSA problems. Naming variables still gets me.",
  "Some people collect sneakers. I collect side projects.",
  "I built document search. Now if only I could find my keys.",
  "My idea of a plot twist? The bug was in the code I trusted.",
  "My favorite project estimate is ‘one evening.’ It never is.",
  "My weekend plans? Depends on what breaks on Friday.",
  "I write docs for future me. He never reads them.",
  "I like dark mode. My ideas are bright enough.",
  "My TODO list has a TODO list.",
  "A clean Git history is how I know I remembered to squash.",
  "It worked on my machine, so naturally I built a whole demo.",
  "The prototype had one button. I still found a way to overthink it.",
  "I opened the editor to fix one line. Anyway, here’s a new feature."
];
let headlineIndex = 0;
let headlineTimer;
let phoneMessageIndex = 0;
let phoneMessageTimer;
let heroVisible = false;
let motionPaused = false;

function shouldMove() {
  return !motion.matches && !motionPaused;
}

const waterRadius = 112;
let waterFrame = 0;
let waterPointerY = 0;

function stopWaterRipple() {
  cancelAnimationFrame(waterFrame);
  waterFrame = 0;
  preview.classList.remove("is-rippling");
}

function drawWaterRipple(time) {
  const width = water.width;
  const height = water.height;
  const scale = Math.max(width / asciiImage.naturalWidth, height / asciiImage.naturalHeight);
  const cropX = (asciiImage.naturalWidth - width / scale) / 2;
  const cropY = (asciiImage.naturalHeight - height / scale) / 2;
  const top = Math.max(0, Math.floor(waterPointerY - waterRadius));
  const bottom = Math.min(height, Math.ceil(waterPointerY + waterRadius));
  waterInk.clearRect(0, 0, width, height);

  for (let row = top; row < bottom; row += 2) {
    const distance = row - waterPointerY;
    const strength = Math.max(0, 1 - Math.abs(distance) / waterRadius);
    const offset = Math.sin(Math.abs(distance) * .16 - time * .012) * 7 * strength;
    const strip = Math.min(2, bottom - row);
    waterInk.drawImage(asciiImage, cropX, cropY + row / scale, width / scale, strip / scale, offset, row, width, strip);
  }

  waterFrame = requestAnimationFrame(drawWaterRipple);
}

preview.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || preview.dataset.view !== "ascii" || !shouldMove() || !waterInk || !asciiImage.naturalWidth) return;
  const bounds = preview.getBoundingClientRect();
  waterPointerY = event.clientY - bounds.top;
  water.style.setProperty("--water-x", `${event.clientX - bounds.left}px`);
  water.style.setProperty("--water-y", `${waterPointerY}px`);
  if (waterFrame) return;

  water.width = preview.clientWidth;
  water.height = preview.clientHeight;
  preview.classList.add("is-rippling");
  waterFrame = requestAnimationFrame(drawWaterRipple);
});
preview.addEventListener("pointerleave", stopWaterRipple);
window.addEventListener("resize", stopWaterRipple);

const points = Array.from({ length: 38 }, (_, index) => ({
  angle: index * 2.39996,
  radius: 32 + Math.sqrt(index) * 15,
  phase: index * .72
}));
let vectorVisible = false;
let pendingFrame = 0;

function drawVector(time) {
  pendingFrame = 0;
  const positions = points.map(({ angle, radius, phase }) => {
    const orbit = angle + Math.sin(time + phase) * .18;
    return {
      x: vector.width / 2 + Math.cos(orbit) * radius * 2.05,
      y: vector.height / 2 + Math.sin(orbit) * radius * .76
    };
  });
  ink.clearRect(0, 0, vector.width, vector.height);

  for (const [index, point] of positions.entries()) {
    for (const peer of positions.slice(index + 1)) {
      const distance = Math.hypot(peer.x - point.x, peer.y - point.y);
      if (distance > 90) continue;
      ink.beginPath();
      ink.moveTo(point.x, point.y);
      ink.lineTo(peer.x, peer.y);
      ink.strokeStyle = `rgba(195, 163, 255, ${(1 - distance / 90) * .72})`;
      ink.stroke();
    }
    ink.beginPath();
    ink.arc(point.x, point.y, index % 5 === 0 ? 4.5 : 2.4, 0, Math.PI * 2);
    ink.fillStyle = index % 5 === 0 ? "#ddc6ff" : "#937ac2";
    ink.fill();
  }

  if (vectorVisible && shouldMove()) {
    pendingFrame = requestAnimationFrame((timestamp) => drawVector(timestamp / 1600));
  }
}

function refreshVector() {
  cancelAnimationFrame(pendingFrame);
  drawVector(0);
}

new IntersectionObserver(([entry]) => {
  vectorVisible = entry.isIntersecting;
  refreshVector();
}).observe(vector);

function scheduleHeadline() {
  clearTimeout(headlineTimer);
  const [verb, phrase] = headlinePhrases[headlineIndex];
  headlineVerb.textContent = verb;
  headline.textContent = phrase;
  if (!shouldMove() || !heroVisible || document.hidden) return;

  headlineTimer = setTimeout(() => {
    headlineIndex = (headlineIndex + 1) % headlinePhrases.length;
    const [nextVerb, next] = headlinePhrases[headlineIndex];
    headlineVerb.textContent = nextVerb;
    let revealed = 0;

    function scramble() {
      headline.textContent = Array.from(next, (character, index) =>
        index < revealed || !/[a-z]/i.test(character)
          ? character
          : scrambleLetters[Math.floor(Math.random() * scrambleLetters.length)]
      ).join("");
      if (revealed++ < next.length) headlineTimer = setTimeout(scramble, 38);
      else scheduleHeadline();
    }

    scramble();
  }, 2350);
}

function resetPhone() {
  phone.style.removeProperty("--phone-x");
  phone.style.removeProperty("--phone-y");
}

function schedulePhoneMessage() {
  clearTimeout(phoneMessageTimer);
  if (!shouldMove() || !heroVisible || document.hidden) return;

  phoneMessageTimer = setTimeout(advancePhoneMessage, 6200);
}

function advancePhoneMessage() {
  phoneMessageIndex = (phoneMessageIndex + 1) % phoneMessages.length;
  phoneMessage.textContent = phoneMessages[phoneMessageIndex];
  schedulePhoneMessage();
}

phoneBubble.addEventListener("click", advancePhoneMessage);
for (const button of phone.querySelectorAll("[data-phone-joke]")) {
  button.addEventListener("click", () => {
    phoneMessage.textContent = button.dataset.phoneJoke;
    schedulePhoneMessage();
  });
}

function syncMotion() {
  if (!shouldMove()) stopWaterRipple();
  document.documentElement.classList.toggle("motion-paused", motionPaused);
  motionToggle.hidden = motion.matches;
  motionToggle.textContent = motionPaused ? "Resume motion" : "Pause motion";
  resetPhone();
  scheduleHeadline();
  schedulePhoneMessage();
  refreshVector();
}

motionToggle.addEventListener("click", () => {
  motionPaused = !motionPaused;
  syncMotion();
});
motion.addEventListener("change", syncMotion);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopWaterRipple();
  scheduleHeadline();
  schedulePhoneMessage();
});

phoneStage.addEventListener("pointermove", (event) => {
  if (!shouldMove() || event.pointerType !== "mouse") return;
  const bounds = phoneStage.getBoundingClientRect();
  const horizontal = (event.clientX - bounds.left) / bounds.width - .5;
  const vertical = (event.clientY - bounds.top) / bounds.height - .5;
  phone.style.setProperty("--phone-x", `${vertical * -16}deg`);
  phone.style.setProperty("--phone-y", `${horizontal * 18}deg`);
});
phoneStage.addEventListener("pointerleave", resetPhone);

new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  scheduleHeadline();
  schedulePhoneMessage();
}).observe(hero);

function animateCount(counter) {
  if (!shouldMove()) return;
  const total = Number(counter.textContent);
  const start = performance.now();

  function update(now) {
    const progress = shouldMove() ? Math.min(1, (now - start) / 1100) : 1;
    counter.textContent = Math.floor(total * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(update);
  }

  update(start);
}

const revealObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("revealed");
    entry.target.querySelectorAll("[data-count]").forEach(animateCount);
    revealObserver.unobserve(entry.target);
  }
}, { threshold: .12 });
document.querySelectorAll("[data-reveal]").forEach((card) => revealObserver.observe(card));

function updateDock() {
  dock.hidden = hero.getBoundingClientRect().bottom > window.innerHeight * .72;
  const readingLine = window.innerHeight * .46;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  const active = atBottom ? sections.at(-1) : sections.findLast((section) =>
    section.getBoundingClientRect().top <= readingLine);
  for (const link of dockLinks) {
    if (link.hash === (active ? `#${active.id}` : "#top")) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

let dockFrame = 0;
function queueDockUpdate() {
  if (dockFrame) return;
  dockFrame = requestAnimationFrame(() => {
    dockFrame = 0;
    updateDock();
  });
}

window.addEventListener("scroll", queueDockUpdate, { passive: true });
window.addEventListener("resize", queueDockUpdate);
syncMotion();
updateDock();
