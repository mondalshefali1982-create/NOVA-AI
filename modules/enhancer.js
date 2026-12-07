// Wave 1 & 2: Magic Prompt Enhancer + Live Zero-Key Web Search Toggle & Citation Renderer
(function () {
  const enhanceChatBtn = document.getElementById("enhanceChatPromptBtn");
  const chatInput = document.getElementById("chatInput");
  const webSearchBtn = document.getElementById("webSearchToggleBtn");
  let webSearchEnabled = false;

  webSearchBtn?.addEventListener("click", () => {
    webSearchEnabled = !webSearchEnabled;
    webSearchBtn.classList.toggle("active", webSearchEnabled);
    webSearchBtn.setAttribute("aria-pressed", String(webSearchEnabled));
  });

  async function enhancePromptValue(inputEl, target, btnEl) {
    if (!inputEl) return;
    const raw = inputEl.value.trim();
    if (!raw) {
      inputEl.focus();
      return;
    }
    const origText = btnEl ? btnEl.textContent : "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "✨ Enhancing...";
    }
    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.ai, {
        action: "enhance_prompt",
        prompt: raw,
        target
      });
      if (res?.enhanced) {
        inputEl.value = res.enhanced;
        inputEl.dispatchEvent(new Event("input"));
      }
    } catch (err) {
      console.warn("[Enhancer] Failed:", err.message);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = origText;
      }
    }
  }

  enhanceChatBtn?.addEventListener("click", () => {
    enhancePromptValue(chatInput, "chat", enhanceChatBtn);
  });

  // Wire Web Search payload + citation pill rendering cleanly into NOVA_CHAT_HOOKS
  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevExtra = hooks.getExtraPayload;
  hooks.getExtraPayload = () => ({
    ...(prevExtra ? prevExtra() : {}),
    webSearch: webSearchEnabled
  });

  const prevResponse = hooks.onChatResponse;
  hooks.onChatResponse = (aiMessageEl, responseObj) => {
    if (prevResponse) prevResponse(aiMessageEl, responseObj);
    const sources = Array.isArray(responseObj?.sources) ? responseObj.sources : [];
    if (!sources.length || !aiMessageEl) return;

    const existing = aiMessageEl.querySelector(".web-citations-bar");
    if (existing) existing.remove();

    const bar = document.createElement("div");
    bar.className = "web-citations-bar";
    bar.innerHTML = sources
      .filter((s) => /^https?:\/\//i.test(String(s.url || "")))
      .map((s, idx) => {
        const esc = window.NOVA_APP.escapeHtml;
        return `<a class="citation-chip" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.snippet || s.title)}">[${idx + 1}] ${esc(s.title)}</a>`;
      })
      .join("");

    aiMessageEl.appendChild(bar);
  };
})();
