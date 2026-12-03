(() => {
  const root = document.documentElement;
  const key = "portfolio-theme";
  try {
    if (localStorage.getItem(key) === "dark") root.dataset.theme = "dark";
  } catch { /* Storage can be disabled in private browsing. */ }

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".theme-toggle");
    const sync = () => button.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
    sync();
    button.hidden = false;
    button.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      sync();
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Session-only theme. */ }
    });
  });
})();
