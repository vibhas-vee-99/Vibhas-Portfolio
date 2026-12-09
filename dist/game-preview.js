(() => {
  const card = document.querySelector(".minor-projects .project-card");
  const image = card.querySelector(".game-preview");
  const buttons = [...card.querySelectorAll("[data-game]")];
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let timer;
  let manuallySelected = false;
  let inView = false;

  function render() {
    const button = buttons[current];
    const suffix = root.dataset.theme === "dark" ? "-dark" : "";
    const revision = suffix ? "?v=black" : button.dataset.game === "vee-chess" ? "?v=full" : "";
    image.src = "assets/" + button.dataset.game + suffix + ".jpg" + revision;
    image.alt = button.textContent + " game preview";
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  }

  function sync() {
    clearInterval(timer);
    render();
    if (!inView) return;
    if (document.hidden || manuallySelected || reducedMotion.matches || root.classList.contains("motion-paused")) return;
    timer = setInterval(() => {
      current = (current + 1) % buttons.length;
      render();
    }, 5000);
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => {
    current = index;
    manuallySelected = true;
    sync();
  }));
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(image);
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
  reducedMotion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
