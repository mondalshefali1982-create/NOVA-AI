// Wave 1: Aurora Light & Midnight Dark Nebula Theme Switcher
(function () {
  const STORAGE_KEY = "novaDarkNebula";
  const body = document.body;
  const quickBtn = document.getElementById("nebulaThemeBtn");
  const settingsToggle = document.getElementById("darkNebulaToggle");

  function applyTheme(isDark) {
    body.classList.toggle("dark-nebula", Boolean(isDark));
    localStorage.setItem(STORAGE_KEY, isDark ? "1" : "0");
    if (settingsToggle) settingsToggle.checked = Boolean(isDark);
    if (quickBtn) {
      quickBtn.textContent = isDark ? "☀️ Aurora" : "🌙 Nebula";
      quickBtn.setAttribute("aria-pressed", String(Boolean(isDark)));
    }
  }

  function toggleTheme() {
    const next = !body.classList.contains("dark-nebula");
    applyTheme(next);
  }

  // Restore saved preference immediately
  const saved = localStorage.getItem(STORAGE_KEY) === "1";
  applyTheme(saved);

  quickBtn?.addEventListener("click", toggleTheme);
  settingsToggle?.addEventListener("change", (e) => applyTheme(e.target.checked));

  window.NOVA_THEME = { apply: applyTheme, toggle: toggleTheme };
})();
