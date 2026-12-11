// Wave 1+: Interactive ChatGPT & Gemini-Grade Split-Screen Live Canvas
(function () {
  const canvasPane = document.getElementById("liveCanvasPane");
  const chatSplit = document.getElementById("chatWorkspaceSplit");
  const canvasFrame = document.getElementById("liveCanvasFrame");
  const canvasMermaid = document.getElementById("liveCanvasMermaid");
  const canvasTitle = document.getElementById("liveCanvasTitle");
  const bundleBadge = document.getElementById("liveCanvasBundleBadge");

  const previewStage = document.getElementById("liveCanvasPreviewStage");
  const codeStage = document.getElementById("liveCanvasCodeStage");
  const consoleStage = document.getElementById("liveCanvasConsoleStage");
  const editorEl = document.getElementById("liveCanvasEditor");
  const editorMeta = document.getElementById("canvasEditorMeta");
  const consoleLogsEl = document.getElementById("liveCanvasConsoleLogs");
  const consoleBadgeEl = document.getElementById("canvasConsoleBadge");

  const tabPreviewBtn = document.getElementById("canvasTabPreview");
  const tabCodeBtn = document.getElementById("canvasTabCode");
  const tabConsoleBtn = document.getElementById("canvasTabConsole");

  const desktopBtn = document.getElementById("canvasDesktopBtn");
  const mobileBtn = document.getElementById("canvasMobileBtn");
  const askAiBtn = document.getElementById("canvasAskAiBtn");
  const copyBtn = document.getElementById("canvasCopyBtn");
  const downloadBtn = document.getElementById("canvasDownloadBtn");
  const expandBtn = document.getElementById("canvasExpandBtn");
  const closeBtn = document.getElementById("canvasCloseBtn");
  const runCodeBtn = document.getElementById("canvasRunCodeBtn");
  const resetCodeBtn = document.getElementById("canvasResetCodeBtn");
  const clearConsoleBtn = document.getElementById("canvasClearConsoleBtn");

  let originalCode = "";
  let activeCode = "";
  let activeLang = "html";
  let activeTab = "preview";
  let activeCanvasToken = "";
  let consoleEntries = [];
  let editorDebounceTimer = null;

  function safeEsc(val) {
    if (window.NOVA_APP?.escapeHtml) return window.NOVA_APP.escapeHtml(val);
    return String(val || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  }

  function updateEditorMeta() {
    if (!editorMeta) return;
    const text = editorEl?.value || activeCode || "";
    const lines = text ? text.split(/\r?\n/).length : 0;
    editorMeta.textContent = `${lines} line${lines === 1 ? "" : "s"} • ${text.length} chars`;
  }

  function renderConsoleLogs() {
    if (!consoleLogsEl) return;
    if (consoleBadgeEl) {
      const errCount = consoleEntries.filter((e) => e.level === "error").length;
      if (consoleEntries.length > 0) {
        consoleBadgeEl.textContent = errCount > 0 ? `${errCount}!` : String(consoleEntries.length);
        consoleBadgeEl.classList.toggle("has-errors", errCount > 0);
        consoleBadgeEl.classList.remove("hidden");
      } else {
        consoleBadgeEl.classList.add("hidden");
      }
    }

    if (consoleEntries.length === 0) {
      consoleLogsEl.innerHTML = `<div class="canvas-console-empty">No console output yet. Any console.log or runtime errors from Preview appear here.</div>`;
      return;
    }

    consoleLogsEl.innerHTML = consoleEntries
      .map(
        (entry) => `
          <div class="canvas-console-row level-${safeEsc(entry.level)}">
            <span class="console-time">${safeEsc(entry.time)}</span>
            <span class="console-level">${safeEsc(entry.level.toUpperCase())}</span>
            <pre class="console-msg">${safeEsc(entry.text)}</pre>
          </div>`
      )
      .join("");
    consoleLogsEl.scrollTop = consoleLogsEl.scrollHeight;
  }

  function clearConsole() {
    consoleEntries = [];
    renderConsoleLogs();
  }

  function switchTab(tab) {
    activeTab = tab;
    tabPreviewBtn?.classList.toggle("active", tab === "preview");
    tabCodeBtn?.classList.toggle("active", tab === "code");
    tabConsoleBtn?.classList.toggle("active", tab === "console");

    tabPreviewBtn?.setAttribute("aria-selected", String(tab === "preview"));
    tabCodeBtn?.setAttribute("aria-selected", String(tab === "code"));
    tabConsoleBtn?.setAttribute("aria-selected", String(tab === "console"));

    previewStage?.classList.toggle("hidden", tab !== "preview");
    codeStage?.classList.toggle("hidden", tab !== "code");
    consoleStage?.classList.toggle("hidden", tab !== "console");

    if (tab === "code" && editorEl) {
      editorEl.value = activeCode;
      updateEditorMeta();
    }
  }

  function buildConsoleHookScript(token) {
    return `<script>
(function(){
  var T=${JSON.stringify(token)};
  function send(level, args){
    try{
      var msg=Array.prototype.slice.call(args).map(function(a){
        if(typeof a==='string') return a;
        try{return JSON.stringify(a);}catch(_){return String(a);}
      }).join(' ');
      window.parent.postMessage({__novaCanvasConsole:true,canvasToken:T,level:level,text:msg},'*');
    }catch(_){}
  }
  ['log','info','warn','error'].forEach(function(lv){
    var orig=console[lv];
    console[lv]=function(){
      send(lv, arguments);
      if(orig) try{orig.apply(console,arguments);}catch(_){}
    };
  });
  window.addEventListener('error', function(e){
    send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e){
    send('error', ['Unhandled Promise Rejection: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason))]);
  });
})();
<\/script>`;
  }

  function injectConsoleIntoHtml(docHtml, token) {
    const hook = buildConsoleHookScript(token);
    if (/<head[^>]*>/i.test(docHtml)) {
      return docHtml.replace(/<head([^>]*)>/i, `<head$1>${hook}`);
    }
    if (/<body[^>]*>/i.test(docHtml)) {
      return docHtml.replace(/<body([^>]*)>/i, `<body$1>${hook}`);
    }
    return `${hook}\n${docHtml}`;
  }

  function buildPreviewDocument(code, lang, token) {
    const normalized = String(lang || "html").toLowerCase();
    let docHtml = String(code || "");

    if (normalized === "svg" && !docHtml.toLowerCase().includes("<html")) {
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f8fafc;">${docHtml}</body></html>`;
    } else if (normalized === "css") {
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${docHtml}</style></head><body><div class="demo-box" style="padding:24px;font-family:Inter,system-ui,sans-serif;"><h2>CSS Live Preview</h2><p>Stylesheet active inside sandboxed Canvas.</p><button class="btn" style="padding:10px 18px;border-radius:10px;border:none;background:#4f46e5;color:#fff;cursor:pointer;">Sample Button</button></div></body></html>`;
    } else if (normalized === "js" || normalized === "javascript") {
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="padding:20px;font-family:Inter,system-ui,sans-serif;background:#f8fafc;color:#0f172a;"><div id="app"></div><pre id="console" style="background:#0f172a;color:#e2e8f0;padding:14px;border-radius:10px;font-size:13px;line-height:1.5;overflow:auto;">// JavaScript Runner Output\n</pre><script>
(function(){
  const out = document.getElementById('console');
  const append = (...a) => { out.textContent += a.map(x => typeof x === 'string' ? x : JSON.stringify(x, null, 2)).join(' ') + '\\n'; };
  const prevLog = console.log;
  console.log = (...a) => { append(...a); prevLog(...a); };
})();
try {
${docHtml}
} catch (err) { console.error(err.message); }
<\/script></body></html>`;
    } else if (normalized === "jsx" || normalized === "react" || normalized === "tsx") {
      const cleanedJsx = docHtml
        .replace(/^\s*import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, "")
        .replace(/export\s+default\s+/g, "const __NovaDefaultExport = ");
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><script src="https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js"><\/script><script src="https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js"><\/script><script src="https://cdn.jsdelivr.net/npm/@babel/standalone/babel.min.js"><\/script><style>body{font-family:Inter,system-ui,sans-serif;margin:0;padding:18px;background:#f8fafc;color:#0f172a;}</style></head><body><div id="root"></div><script type="text/babel">
const { useState, useEffect, useMemo, useRef } = React;
${cleanedJsx}
const TargetComp = typeof __NovaDefaultExport !== 'undefined' ? __NovaDefaultExport : (typeof App !== 'undefined' ? App : null);
if (TargetComp) {
  ReactDOM.createRoot(document.getElementById('root')).render(<TargetComp />);
}
<\/script></body></html>`;
    } else if (!docHtml.toLowerCase().includes("<html") && !docHtml.toLowerCase().includes("<!doctype")) {
      docHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:Inter,system-ui,sans-serif;padding:20px;color:#0f172a;margin:0;}</style></head><body>${docHtml}</body></html>`;
    }

    return injectConsoleIntoHtml(docHtml, token);
  }

  function renderPreviewOutput(code, lang) {
    const normalized = String(lang || "html").toLowerCase();
    activeCanvasToken = `cv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    clearConsole();

    if (normalized === "mermaid") {
      if (canvasTitle) canvasTitle.textContent = "Mermaid Diagram Preview";
      canvasFrame?.classList.add("hidden");
      canvasMermaid?.classList.remove("hidden");
      renderMermaidInCanvas(code);
      return;
    }

    if (canvasTitle) canvasTitle.textContent = `${normalized.toUpperCase()} Live Preview`;
    canvasMermaid?.classList.add("hidden");
    canvasFrame?.classList.remove("hidden");

    if (canvasFrame) {
      canvasFrame.srcdoc = buildPreviewDocument(code, normalized, activeCanvasToken);
    }
  }

  function collectBundledCodeFromMessage(blockEl, primaryCode, primaryLang) {
    const norm = String(primaryLang || "html").toLowerCase();
    const messageEl = blockEl?.closest(".message.ai, .nova-formatted");
    if (!messageEl || !["html", "htm", "css", "js", "javascript"].includes(norm)) {
      return { code: primaryCode, lang: norm, bundledLabel: "" };
    }

    const blocks = [...messageEl.querySelectorAll(".nova-code-block")];
    if (blocks.length <= 1) {
      return { code: primaryCode, lang: norm, bundledLabel: "" };
    }

    let htmlPart = norm === "html" || norm === "htm" ? primaryCode : "";
    let cssParts = norm === "css" ? [primaryCode] : [];
    let jsParts = norm === "js" || norm === "javascript" ? [primaryCode] : [];

    blocks.forEach((b) => {
      if (b === blockEl) return;
      const bLang = b.querySelector(".nova-code-lang")?.textContent?.trim().toLowerCase() || "";
      const bCode = b.querySelector("pre code")?.textContent || "";
      if (!bCode.trim()) return;
      if ((bLang === "html" || bLang === "htm") && !htmlPart) {
        htmlPart = bCode;
      } else if (bLang === "css") {
        cssParts.push(bCode);
      } else if (bLang === "js" || bLang === "javascript") {
        jsParts.push(bCode);
      }
    });

    // If an HTML block exists alongside sibling CSS/JS blocks, compose them cleanly
    if (htmlPart && (cssParts.length > 0 || jsParts.length > 0)) {
      let merged = htmlPart;
      const styleTag = cssParts.length ? `<style>\n${cssParts.join("\n\n")}\n</style>` : "";
      const scriptTag = jsParts.length ? `<script>\n${jsParts.join("\n\n")}\n<\/script>` : "";

      if (styleTag && !/<style[\s>]/i.test(merged)) {
        merged = /<\/head>/i.test(merged)
          ? merged.replace(/<\/head>/i, `${styleTag}\n</head>`)
          : `${styleTag}\n${merged}`;
      }
      if (scriptTag && !/<script[\s>]/i.test(merged)) {
        merged = /<\/body>/i.test(merged)
          ? merged.replace(/<\/body>/i, `${scriptTag}\n</body>`)
          : `${merged}\n${scriptTag}`;
      }

      const parts = ["HTML"];
      if (cssParts.length) parts.push("CSS");
      if (jsParts.length) parts.push("JS");
      return { code: merged, lang: "html", bundledLabel: `Bundled ${parts.join(" + ")}` };
    }

    return { code: primaryCode, lang: norm, bundledLabel: "" };
  }

  function openCodeCanvas(code, lang = "html", options = {}) {
    if (!canvasPane) return;
    originalCode = code || "";
    activeCode = originalCode;
    activeLang = String(lang || "html").toLowerCase();

    if (bundleBadge) {
      if (options.bundledLabel) {
        bundleBadge.textContent = options.bundledLabel;
        bundleBadge.classList.remove("hidden");
      } else {
        bundleBadge.classList.add("hidden");
      }
    }

    canvasPane.classList.remove("hidden");
    chatSplit?.classList.add("has-open-canvas");

    if (editorEl) {
      editorEl.value = activeCode;
      updateEditorMeta();
    }

    switchTab("preview");
    renderPreviewOutput(activeCode, activeLang);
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

  // Live Sandbox Console Message Receiver
  window.addEventListener("message", (event) => {
    if (!canvasFrame || event.source !== canvasFrame.contentWindow) return;
    const data = event.data;
    if (!data || data.__novaCanvasConsole !== true || data.canvasToken !== activeCanvasToken) return;
    const now = new Date();
    const time = now.toTimeString().slice(0, 8);
    consoleEntries.push({
      level: ["log", "info", "warn", "error"].includes(data.level) ? data.level : "log",
      text: String(data.text || "").slice(0, 800),
      time
    });
    if (consoleEntries.length > 80) consoleEntries.shift();
    renderConsoleLogs();
  });

  // Tabs & Live Editor Handlers
  tabPreviewBtn?.addEventListener("click", () => switchTab("preview"));
  tabCodeBtn?.addEventListener("click", () => switchTab("code"));
  tabConsoleBtn?.addEventListener("click", () => switchTab("console"));

  editorEl?.addEventListener("input", () => {
    activeCode = editorEl.value;
    updateEditorMeta();
    clearTimeout(editorDebounceTimer);
    editorDebounceTimer = setTimeout(() => {
      renderPreviewOutput(activeCode, activeLang);
    }, 650);
  });

  runCodeBtn?.addEventListener("click", () => {
    activeCode = editorEl?.value ?? activeCode;
    renderPreviewOutput(activeCode, activeLang);
    switchTab("preview");
  });

  resetCodeBtn?.addEventListener("click", () => {
    activeCode = originalCode;
    if (editorEl) editorEl.value = activeCode;
    updateEditorMeta();
    renderPreviewOutput(activeCode, activeLang);
  });

  clearConsoleBtn?.addEventListener("click", clearConsole);

  desktopBtn?.addEventListener("click", () => {
    desktopBtn.classList.add("active");
    mobileBtn?.classList.remove("active");
    canvasFrame?.classList.remove("mobile-preview");
    switchTab("preview");
  });

  mobileBtn?.addEventListener("click", () => {
    mobileBtn.classList.add("active");
    desktopBtn?.classList.remove("active");
    canvasFrame?.classList.add("mobile-preview");
    switchTab("preview");
  });

  askAiBtn?.addEventListener("click", () => {
    const chatInput = document.getElementById("chatInput");
    if (!chatInput) return;
    const snippet = activeCode.slice(0, 1200);
    chatInput.value = `Update this ${activeLang.toUpperCase()} Canvas code:\n\`\`\`${activeLang}\n${snippet}\n\`\`\`\nInstruction: `;
    chatInput.dispatchEvent(new Event("input"));
    chatInput.focus();
  });

  copyBtn?.addEventListener("click", async () => {
    if (!activeCode) return;
    await navigator.clipboard?.writeText(activeCode).catch(() => {});
    const prev = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = prev || "Copy"), 1500);
  });

  downloadBtn?.addEventListener("click", () => {
    if (!activeCode) return;
    const extMap = { html: "html", htm: "html", svg: "svg", css: "css", js: "js", javascript: "js", mermaid: "mmd", jsx: "jsx", react: "jsx" };
    const ext = extMap[activeLang] || "html";
    const exportContent = ext === "html" ? buildPreviewDocument(activeCode, activeLang, "export").replace(/<script>\s*\(function\(\)\{\s*var T="export"[\s\S]*?<\/script>/i, "") : activeCode;
    const blob = new Blob([exportContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nova-canvas-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  expandBtn?.addEventListener("click", () => {
    if (!canvasPane) return;
    const isExpanded = canvasPane.classList.toggle("expanded");
    expandBtn.textContent = isExpanded ? "🗗" : "⛶";
    expandBtn.title = isExpanded ? "Exit fullscreen Canvas" : "Expand fullscreen Canvas";
  });

  function closeCanvas() {
    canvasPane?.classList.add("hidden");
    canvasPane?.classList.remove("expanded");
    chatSplit?.classList.remove("has-open-canvas");
    if (expandBtn) expandBtn.textContent = "⛶";
  }

  closeBtn?.addEventListener("click", closeCanvas);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && canvasPane?.classList.contains("expanded")) {
      canvasPane.classList.remove("expanded");
      if (expandBtn) expandBtn.textContent = "⛶";
    }
  });

  const PREVIEWABLE = new Set(["html", "htm", "svg", "css", "js", "javascript", "jsx", "react", "mermaid"]);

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

      // Group Copy + Preview cleanly on the right of the code header
      let actionsWrap = header.querySelector(".nova-code-header-actions");
      if (!actionsWrap) {
        actionsWrap = document.createElement("div");
        actionsWrap.className = "nova-code-header-actions";
        const copyExisting = header.querySelector(".nova-copy-code-btn");
        if (copyExisting) actionsWrap.appendChild(copyExisting);
        header.appendChild(actionsWrap);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nova-copy-code-btn nova-preview-code-btn";
      btn.innerHTML = `<span aria-hidden="true">▶</span><span>Preview Live</span>`;
      btn.addEventListener("click", () => {
        const rawCode = codeEl.textContent || "";
        const bundled = collectBundledCodeFromMessage(block, rawCode, lang);
        openCodeCanvas(bundled.code, bundled.lang, { bundledLabel: bundled.bundledLabel });
      });
      actionsWrap.appendChild(btn);
    });
  }

  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevRender = hooks.onMessageRendered;
  hooks.onMessageRendered = (el) => {
    if (prevRender) prevRender(el);
    attachPreviewButtons(el);
  };

  window.NOVA_CANVAS = { open: openCodeCanvas, close: closeCanvas };
})();
