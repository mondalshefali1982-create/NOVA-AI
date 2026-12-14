// Wave 4: Encrypted Bring Your Own API Key (BYOK) Controller
(function () {
  const geminiInput = document.getElementById("byokGeminiInput");
  const openrouterInput = document.getElementById("byokOpenRouterInput");
  const saveBtn = document.getElementById("saveByokBtn");
  const clearBtn = document.getElementById("clearByokBtn");
  const badgeEl = document.getElementById("byokStatusBadge");
  const feedbackEl = document.getElementById("byokFeedback");

  function renderStatus(data) {
    if (!badgeEl) return;
    const parts = [];
    if (data?.hasGemini) parts.push(`Gemini: ${data.geminiMask || "Configured"}`);
    if (data?.hasOpenRouter) parts.push(`OpenRouter: ${data.openrouterMask || "Configured"}`);
    if (parts.length > 0) {
      badgeEl.textContent = "🔐 BYOK Active";
      if (feedbackEl) feedbackEl.textContent = `Encrypted keys stored: ${parts.join(" • ")}`;
    } else {
      badgeEl.textContent = "Shared Tier";
      if (feedbackEl) feedbackEl.textContent = "No custom keys configured. Using NOVA server defaults.";
    }
  }

  async function loadByokStatus() {
    if (!window.state?.authToken) {
      if (badgeEl) badgeEl.textContent = "Login Required";
      if (feedbackEl) feedbackEl.textContent = "Sign in to configure encrypted personal API keys.";
      return;
    }
    try {
      const data = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.auth, {
        action: "get_byok_status"
      });
      renderStatus(data);
    } catch {
      if (feedbackEl) feedbackEl.textContent = "Could not load API key status.";
    }
  }

  saveBtn?.addEventListener("click", async () => {
    if (!window.state?.authToken) {
      alert("Please sign in first to save encrypted API keys.");
      return;
    }
    const payload = { action: "save_byok" };
    if (geminiInput?.value.trim()) payload.geminiKey = geminiInput.value.trim();
    if (openrouterInput?.value.trim()) payload.openrouterKey = openrouterInput.value.trim();

    if (!payload.geminiKey && !payload.openrouterKey) {
      if (feedbackEl) feedbackEl.textContent = "Enter at least one API key to encrypt and save.";
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "🔐 Encrypting...";
    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.auth, payload);
      if (geminiInput) geminiInput.value = "";
      if (openrouterInput) openrouterInput.value = "";
      renderStatus(res);
    } catch (err) {
      if (feedbackEl) feedbackEl.textContent = err.message || "Failed to save encrypted keys.";
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "🔐 Encrypt & Save Keys";
    }
  });

  clearBtn?.addEventListener("click", async () => {
    if (!window.state?.authToken) return;
    clearBtn.disabled = true;
    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.auth, {
        action: "clear_byok"
      });
      if (geminiInput) geminiInput.value = "";
      if (openrouterInput) openrouterInput.value = "";
      renderStatus(res);
    } catch (err) {
      if (feedbackEl) feedbackEl.textContent = err.message || "Could not clear keys.";
    } finally {
      clearBtn.disabled = false;
    }
  });

  setTimeout(loadByokStatus, 700);
})();
