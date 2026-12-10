// Wave 1: Interactive Split-Screen Live Code & Mermaid Diagram Canvas in Chat
(function () {
  const canvasPane = document.getElementById("liveCanvasPane");
  const canvasFrame = document.getElementById("liveCanvasFrame");
  const canvasMermaid = document.getElementById("liveCanvasMermaid");
  const canvasTitle = document.getElementById("liveCanvasTitle");
  const desktopBtn = document.getElementById("canvasDesktopBtn");
  const mobileBtn = document.getElementById("canvasMobileBtn");
  const copyBtn = document.getElementById("canvasCopyBtn");
  const closeBtn = document.getElementById("canvasCloseBtn");

  let activeCode = "";

  function openCodeCanvas(code, lang = "html") {
    if (!canvasPane) return;
    activeCode = code || "";
    canvasPane.classList.remove("hidden");

    const normalized = String(lang || "html").toLowerCase();
    if (normalized === "mermaid") {
      canvasTitle.textContent = "Mermaid Diagram Preview";
      canvasFrame?.classList.add("hidden");
      canvasMermaid?.classList.remove("hidden");
      renderMermaidInCanvas(activeCode);
      return;
    }

    canvasTitle.textContent = `${normalized.toUpperCase()} Live Preview`;
    canvasMermaid?.classList.add("hidden");
    canvasFrame?.classList.remove("hidden");

    let docHtml = activeCode;
    if (normalized === "svg" && !activeCode.toLowerCase().includes("<html")) {
      docHtml = `<!DOCTYPE html><html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f8fafc;">${activeCode}</body></html>`;
    } else if (normalized === "css" || normalized === "javascript" || normalized === "js") {
      docHtml = normalized === "css"
        ? `<!DOCTYPE html><html><head><style>${activeCode}</style></head><body><div class="demo-box" style="padding:24px;font-family:sans-serif;"><h2>CSS Preview</h2><p>Stylesheet applied inside sandbox.</p><button>Button</button></div></body></html>`
        : `<!DOCTYPE html><html><body style="padding:20px;font-family:sans-serif;"><div id="app"></div><pre id="console" style="background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;"></pre><script>const log=(...a)=>{document.getElementById('console').textContent+=a.join(' ')+'\\n';};console.log=log;\n${activeCode}\n</script></body></html>`;
    } else if (!activeCode.toLowerCase().includes("<html") && !activeCode.toLowerCase().includes("<!doctype")) {
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Inter,system-ui,sans-serif;padding:20px;color:#0f172a;}</style></head><body>${activeCode}</body></html>`;
    }

    if (canvasFrame) {
      canvasFrame.srcdoc = docHtml;
    }
  }

  async function renderMermaidInCanvas(code) {
    if (!canvasMermaid) return;
    canvasMermaid.innerHTML = `<div style="color:#64748b;font-size:0.85rem;">Rendering diagram...</div>`;
    try {
      if (window.mermaid) {
        window.mermaid.initialize({ startOnLoad: false, theme: "default", securityLevel: "strict" });
        const id = "nova_canvas_mmd_" + Date.now();
        const { svg } = await window.mermaid.render(id, code);
        canvasMermaid.innerHTML = svg;
      } else {
        canvasMermaid.textContent = code;
      }
    } catch {
      canvasMermaid.textContent = "Invalid Mermaid syntax:\n\n" + code;
    }
  }

  desktopBtn?.addEventListener("click", () => {
    desktopBtn.classList.add("active");
    mobileBtn?.classList.remove("active");
    canvasFrame?.classList.remove("mobile-preview");
  });

  mobileBtn?.addEventListener("click", () => {
    mobileBtn.classList.add("active");
    desktopBtn?.classList.remove("active");
    canvasFrame?.classList.add("mobile-preview");
  });

  copyBtn?.addEventListener("click", async () => {
    if (!activeCode) return;
    await navigator.clipboard?.writeText(activeCode).catch(() => {});
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
  });

  closeBtn?.addEventListener("click", () => canvasPane?.classList.add("hidden"));

  const PREVIEWABLE = new Set(["html", "htm", "svg", "css", "js", "javascript", "mermaid"]);

  function attachPreviewButtons(container) {
    if (!container) return;
    const blocks = container.querySelectorAll(".nova-code-block");
    blocks.forEach((block) => {
      const header = block.querySelector(".nova-code-header");
      const langEl = block.querySelector(".nova-code-lang");
      const codeEl = block.querySelector("pre code");
      if (!header || !langEl || !codeEl || header.querySelector(".nova-preview-code-btn")) return;

      const lang = langEl.textContent.trim().toLowerCase();
      if (!PREVIEWABLE.has(lang)) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nova-copy-code-btn nova-preview-code-btn";
      btn.textContent = "▶ Preview Live";
      btn.addEventListener("click", () => {
        openCodeCanvas(codeEl.textContent || "", lang);
      });
      header.appendChild(btn);
    });
  }

  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevRender = hooks.onMessageRendered;
  hooks.onMessageRendered = (el) => {
    if (prevRender) prevRender(el);
    attachPreviewButtons(el);
  };

  window.NOVA_CANVAS = { open: openCodeCanvas };
})();
