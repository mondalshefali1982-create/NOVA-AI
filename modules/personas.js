// Wave 2: Custom AI Personas & Gems
(function () {
  const STORAGE_KEY = "novaCustomPersonas";
  const ACTIVE_KEY = "novaActivePersonaId";

  const PRESETS = [
    { id: "default", name: "Default NOVA", icon: "🌟", systemPrompt: "", builtin: true },
    { id: "reviewer", name: "Code Reviewer", icon: "🔍", systemPrompt: "Act as a strict senior software engineer. Identify bugs, security flaws, edge cases, and performance bottlenecks concisely.", builtin: true },
    { id: "coach", name: "Startup Coach", icon: "🚀", systemPrompt: "Act as a sharp Y-Combinator-style startup mentor. Focus on distribution, pricing, MVP scope, and measurable validation steps.", builtin: true },
    { id: "tutor", name: "Exam Tutor", icon: "🎓", systemPrompt: "Act as a patient Socratic tutor. Explain concepts step by step from first principles, use clear analogies, and end with 2 quick practice questions.", builtin: true }
  ];

  const btn = document.getElementById("personaSelectorBtn");
  const menu = document.getElementById("personaDropdownMenu");
  const list = document.getElementById("personaOptionsList");
  const activeIcon = document.getElementById("activePersonaIcon");
  const activeName = document.getElementById("activePersonaName");
  const modal = document.getElementById("personaModal");
  const openModalBtn = document.getElementById("openNewPersonaBtn");
  const closeModalBtn = document.getElementById("closePersonaModalBtn");
  const saveBtn = document.getElementById("savePersonaBtn");
  const nameInput = document.getElementById("personaNameInput");
  const iconInput = document.getElementById("personaIconInput");
  const promptInput = document.getElementById("personaPromptInput");

  let customPersonas = [];
  try {
    customPersonas = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {}
  let activeId = localStorage.getItem(ACTIVE_KEY) || "default";

  function allPersonas() {
    return [...PRESETS, ...customPersonas];
  }

  function getActivePersona() {
    return allPersonas().find((p) => p.id === activeId) || PRESETS[0];
  }

  function renderPersonas() {
    const active = getActivePersona();
    if (activeIcon) activeIcon.textContent = active.icon || "🌟";
    if (activeName) activeName.textContent = active.name || "Default NOVA";

    if (!list) return;
    const esc = window.NOVA_APP.escapeHtml;
    list.innerHTML = allPersonas()
      .map((p) => {
        const isSel = p.id === active.id;
        return `
          <div class="model-option-item ${isSel ? "active" : ""}" data-persona-id="${esc(p.id)}">
            <span class="model-opt-icon">${esc(p.icon || "✨")}</span>
            <div class="model-opt-info">
              <strong>${esc(p.name)}</strong>
              <small>${esc(p.systemPrompt ? p.systemPrompt.slice(0, 56) + "..." : "Standard all-purpose intelligence")}</small>
            </div>
            ${!p.builtin ? `<button type="button" class="ghost-btn-xs delete-persona-btn" data-del-persona="${esc(p.id)}" title="Delete Gem">✕</button>` : ""}
          </div>
        `;
      })
      .join("");

    list.querySelectorAll("[data-persona-id]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-del-persona]")) return;
        activeId = el.dataset.personaId;
        localStorage.setItem(ACTIVE_KEY, activeId);
        renderPersonas();
        menu?.classList.add("hidden");
      });
    });

    list.querySelectorAll("[data-del-persona]").forEach((delBtn) => {
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const delId = delBtn.dataset.delPersona;
        customPersonas = customPersonas.filter((p) => p.id !== delId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customPersonas));
        if (activeId === delId) {
          activeId = "default";
          localStorage.setItem(ACTIVE_KEY, activeId);
        }
        renderPersonas();
        if (window.state?.authToken) {
          window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
            action: "persona",
            subAction: "delete",
            id: delId
          }).catch(() => {});
        }
      });
    });
  }

  btn?.addEventListener("click", (e) => {
    e.stopPropagation();
    menu?.classList.toggle("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#personaSelectorWrap")) {
      menu?.classList.add("hidden");
    }
  });

  openModalBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    menu?.classList.add("hidden");
    modal?.classList.remove("hidden");
  });

  closeModalBtn?.addEventListener("click", () => modal?.classList.add("hidden"));

  saveBtn?.addEventListener("click", async () => {
    const name = nameInput?.value.trim();
    const icon = iconInput?.value.trim() || "✨";
    const systemPrompt = promptInput?.value.trim();
    if (!name || !systemPrompt) return;

    const item = {
      id: `gem_${Date.now()}`,
      name: name.slice(0, 60),
      icon: icon.slice(0, 4),
      systemPrompt: systemPrompt.slice(0, 600),
      createdAt: new Date().toISOString()
    };

    customPersonas.unshift(item);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customPersonas));
    activeId = item.id;
    localStorage.setItem(ACTIVE_KEY, activeId);
    if (nameInput) nameInput.value = "";
    if (promptInput) promptInput.value = "";
    modal?.classList.add("hidden");
    renderPersonas();

    if (window.state?.authToken) {
      try {
        await window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
          action: "persona",
          subAction: "upsert",
          persona: item
        });
      } catch {}
    }
  });

  // Sync cloud personas on load when logged in
  async function syncFromCloud() {
    if (!window.state?.authToken) return;
    try {
      const res = await fetch(`${window.NOVA_BACKEND_BASE_URL || ""}/api/sync?action=persona`, {
        headers: { Authorization: `Bearer ${window.state.authToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.personas) && data.personas.length > 0) {
        customPersonas = data.personas;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customPersonas));
        renderPersonas();
      }
    } catch {}
  }

  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevExtra = hooks.getExtraPayload;
  hooks.getExtraPayload = () => ({
    ...(prevExtra ? prevExtra() : {}),
    personaPrompt: getActivePersona().systemPrompt || ""
  });

  renderPersonas();
  setTimeout(syncFromCloud, 800);
})();
