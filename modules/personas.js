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

  const wrap = document.getElementById("personaSelectorWrap");
  const btn = document.getElementById("personaSelectorBtn");
  const menu = document.getElementById("personaDropdownMenu");
  const list = document.getElementById("personaOptionsList");
  const activeIcon = document.getElementById("activePersonaIcon");
  const activeName = document.getElementById("activePersonaName");
  const welcomeChipsEl = document.getElementById("welcomeGemsChips");
  const quickNewGemBtn = document.getElementById("quickNewGemBtn");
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

  function safeEsc(val) {
    if (window.NOVA_APP?.escapeHtml) return window.NOVA_APP.escapeHtml(val);
    return String(val || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  }

  function allPersonas() {
    return [...PRESETS, ...customPersonas];
  }

  function getActivePersona() {
    return allPersonas().find((p) => p.id === activeId) || PRESETS[0];
  }

  function setMenuOpen(isOpen) {
    if (!menu || !wrap) return;
    menu.classList.toggle("hidden", !isOpen);
    wrap.classList.toggle("open", Boolean(isOpen));
    btn?.setAttribute("aria-expanded", String(Boolean(isOpen)));

    // Prevent overlap with AI Model dropdown
    if (isOpen) {
      const modelMenu = document.getElementById("modelDropdownMenu");
      const modelWrap = document.getElementById("modelSelectorWrapper");
      const modelBtn = document.getElementById("modelSelectorBtn");
      modelMenu?.classList.add("hidden");
      modelWrap?.classList.remove("open");
      modelBtn?.setAttribute("aria-expanded", "false");
    }
  }

  function selectPersona(id) {
    activeId = id || "default";
    localStorage.setItem(ACTIVE_KEY, activeId);
    renderPersonas();
    setMenuOpen(false);
  }

  function renderWelcomeChips() {
    if (!welcomeChipsEl) return;
    const active = getActivePersona();
    const visibleGems = allPersonas().slice(0, 6);
    welcomeChipsEl.innerHTML =
      visibleGems
        .map((p) => {
          const isSel = p.id === active.id;
          return `<button type="button" class="welcome-gem-chip ${isSel ? "active" : ""}" data-welcome-gem="${safeEsc(p.id)}" title="${safeEsc(p.systemPrompt || "Standard all-purpose NOVA")}">${safeEsc(p.icon || "✨")} ${safeEsc(p.name)}</button>`;
        })
        .join("") +
      `<button type="button" class="welcome-gem-chip welcome-gem-create" id="welcomeCreateGemBtn">✨ + Create Gem</button>`;

    welcomeChipsEl.querySelectorAll("[data-welcome-gem]").forEach((chip) => {
      chip.addEventListener("click", () => selectPersona(chip.dataset.welcomeGem));
    });
    document.getElementById("welcomeCreateGemBtn")?.addEventListener("click", openGemModal);
  }

  function renderPersonas() {
    const active = getActivePersona();
    if (activeIcon) activeIcon.textContent = active.icon || "🌟";
    if (activeName) activeName.textContent = active.name || "Default NOVA";
    renderWelcomeChips();

    if (!list) return;
    list.innerHTML = allPersonas()
      .map((p) => {
        const isSel = p.id === active.id;
        return `
          <div class="model-option-card persona-option-item ${isSel ? "active" : ""}" role="button" tabindex="0" data-persona-id="${safeEsc(p.id)}">
            <div class="model-card-icon-box">${safeEsc(p.icon || "✨")}</div>
            <div class="model-card-content">
              <div class="model-card-title-row">
                <span class="model-card-name">${safeEsc(p.name)}</span>
                ${p.builtin ? `<span class="model-card-badge">Built-in</span>` : `<span class="model-card-badge accent">Custom Gem</span>`}
              </div>
              <span class="model-card-desc">${safeEsc(p.systemPrompt ? p.systemPrompt.slice(0, 62) + (p.systemPrompt.length > 62 ? "..." : "") : "Standard all-purpose NOVA intelligence")}</span>
            </div>
            ${!p.builtin
              ? `<button type="button" class="ghost-btn-xs delete-persona-btn" data-del-persona="${safeEsc(p.id)}" title="Delete Gem">✕</button>`
              : `<span class="model-card-check">✓</span>`}
          </div>
        `;
      })
      .join("");

    list.querySelectorAll("[data-persona-id]").forEach((el) => {
      const selectThis = (e) => {
        if (e.target.closest("[data-del-persona]")) return;
        selectPersona(el.dataset.personaId);
      };
      el.addEventListener("click", selectThis);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectThis(e);
        }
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
        if (window.state?.authToken && window.NOVA_APP?.callBackend) {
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
    const currentlyHidden = menu?.classList.contains("hidden");
    setMenuOpen(Boolean(currentlyHidden));
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#personaSelectorWrap")) {
      setMenuOpen(false);
    }
  });

  function openGemModal() {
    setMenuOpen(false);
    modal?.classList.remove("hidden");
    setTimeout(() => nameInput?.focus(), 40);
  }

  function closeGemModal() {
    modal?.classList.add("hidden");
  }

  openModalBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    openGemModal();
  });

  quickNewGemBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    openGemModal();
  });

  closeModalBtn?.addEventListener("click", closeGemModal);

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeGemModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setMenuOpen(false);
      closeGemModal();
    }
  });

  saveBtn?.addEventListener("click", async () => {
    const name = nameInput?.value.trim();
    const icon = iconInput?.value.trim() || "✨";
    const systemPrompt = promptInput?.value.trim();
    if (!name) {
      nameInput?.focus();
      return;
    }
    if (!systemPrompt) {
      promptInput?.focus();
      return;
    }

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
    closeGemModal();
    renderPersonas();

    if (window.state?.authToken && window.NOVA_APP?.callBackend) {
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

  window.NOVA_PERSONAS = {
    openMenu: () => setMenuOpen(true),
    openCreator: openGemModal,
    select: selectPersona
  };

  renderPersonas();
  setTimeout(syncFromCloud, 800);
})();
