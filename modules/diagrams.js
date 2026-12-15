// Wave 3+: Dedicated Pro AI Diagram & Flowchart Studio (Mermaid + 3x HD PNG + PDF Export + History)
(function () {
  const HISTORY_KEY = "novaDiagramHistory";
  const MAX_HISTORY = 18;

  const typeEl = document.getElementById("diagramType");
  const themeEl = document.getElementById("diagramThemeSelect");
  const bgEl = document.getElementById("diagramBgSelect");
  const promptEl = document.getElementById("diagramPrompt");
  const generateBtn = document.getElementById("generateDiagramBtn");
  const refineBox = document.getElementById("diagramRefineBox");
  const refineInput = document.getElementById("diagramRefineInput");
  const refineBtn = document.getElementById("diagramRefineBtn");

  const stageEl = document.getElementById("diagramOutputStage");
  const canvasCard = document.getElementById("diagramCanvasCard");
  const codeStageEl = document.getElementById("diagramCodeStage");
  const codeEditorEl = document.getElementById("diagramCodeEditor");
  const codeStatusEl = document.getElementById("diagramCodeStatus");
  const renderCodeBtn = document.getElementById("renderDiagramCodeBtn");

  const tabVisualBtn = document.getElementById("diagramTabVisual");
  const tabCodeBtn = document.getElementById("diagramTabCode");
  const zoomOutBtn = document.getElementById("diagramZoomOutBtn");
  const zoomResetBtn = document.getElementById("diagramZoomResetBtn");
  const zoomInBtn = document.getElementById("diagramZoomInBtn");
  const fullscreenBtn = document.getElementById("diagramFullscreenBtn");

  const copyBtn = document.getElementById("copyDiagramBtn");
  const svgBtn = document.getElementById("downloadDiagramSvgBtn");
  const pngBtn = document.getElementById("downloadDiagramPngBtn");
  const pdfBtn = document.getElementById("downloadDiagramPdfBtn");

  const recentListEl = document.getElementById("diagramRecentList");
  const clearHistoryBtn = document.getElementById("clearDiagramHistoryBtn");
  const templatesBar = document.getElementById("diagramTemplatesBar");

  let lastMermaidCode = "";
  let lastSvgMarkup = "";
  let currentZoom = 1;
  let historyItems = [];
  try {
    historyItems = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    if (!Array.isArray(historyItems)) historyItems = [];
  } catch {
    historyItems = [];
  }

  function safeEsc(val) {
    if (window.NOVA_APP?.escapeHtml) return window.NOVA_APP.escapeHtml(val);
    return String(val || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  }

  function setExportsEnabled(enabled) {
    [copyBtn, svgBtn, pngBtn, pdfBtn].forEach((b) => {
      if (b) b.disabled = !enabled;
    });
    if (refineBox) {
      refineBox.classList.toggle("hidden", !enabled);
    }
  }

  function applyZoom() {
    const svg = stageEl?.querySelector("svg");
    if (svg) {
      svg.style.transform = `scale(${currentZoom})`;
      svg.style.transformOrigin = "top center";
    }
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(currentZoom * 100)}%`;
    }
  }

  function switchViewTab(mode) {
    const isCode = mode === "code";
    tabVisualBtn?.classList.toggle("active", !isCode);
    tabCodeBtn?.classList.toggle("active", isCode);
    tabVisualBtn?.setAttribute("aria-selected", String(!isCode));
    tabCodeBtn?.setAttribute("aria-selected", String(isCode));
    stageEl?.classList.toggle("hidden", isCode);
    codeStageEl?.classList.toggle("hidden", !isCode);
    if (isCode && codeEditorEl) {
      codeEditorEl.value = lastMermaidCode;
    }
  }

  function getMermaidConfig(themeChoice) {
    const base = {
      startOnLoad: false,
      securityLevel: "strict",
      flowchart: { htmlLabels: false, useMaxWidth: false, curve: "basis" },
      sequence: { useMaxWidth: false },
      er: { useMaxWidth: false },
      class: { useMaxWidth: false },
      gantt: { useMaxWidth: false }
    };

    if (themeChoice === "indigo") {
      return {
        ...base,
        theme: "base",
        themeVariables: {
          primaryColor: "#eef2ff",
          primaryTextColor: "#1e1b4b",
          primaryBorderColor: "#4f46e5",
          lineColor: "#4f46e5",
          secondaryColor: "#e0f2fe",
          secondaryTextColor: "#0c4a6e",
          tertiaryColor: "#f8fafc",
          nodeTextColor: "#0f172a"
        }
      };
    }
    if (["dark", "forest", "neutral"].includes(themeChoice)) {
      return { ...base, theme: themeChoice };
    }
    return {
      ...base,
      theme: "default",
      themeVariables: {
        primaryTextColor: "#0f172a",
        nodeTextColor: "#0f172a",
        secondaryTextColor: "#0f172a"
      }
    };
  }

  async function renderMermaid(code) {
    if (!stageEl) return;
    const trimmed = String(code || "").trim();
    if (!trimmed) return;

    const themeChoice = themeEl?.value || "default";
    stageEl.classList.toggle("dark-stage", themeChoice === "dark");

    if (!window.mermaid) {
      stageEl.textContent = trimmed;
      return;
    }

    window.mermaid.initialize(getMermaidConfig(themeChoice));
    try {
      const { svg } = await window.mermaid.render("nova_studio_mmd_" + Date.now(), trimmed);
      lastSvgMarkup = svg;
      stageEl.innerHTML = svg;
      const svgEl = stageEl.querySelector("svg");
      if (svgEl) {
        svgEl.style.maxWidth = "100%";
        svgEl.style.height = "auto";
      }
      applyZoom();
      setExportsEnabled(true);
      if (codeEditorEl) codeEditorEl.value = trimmed;
      if (codeStatusEl) codeStatusEl.textContent = "Diagram rendered cleanly";
    } catch (err) {
      lastSvgMarkup = "";
      setExportsEnabled(false);
      stageEl.innerHTML = `<pre style="white-space:pre-wrap;color:#ef4444;font-size:0.82rem;">Mermaid Syntax Error: ${safeEsc(err?.message || "Invalid syntax")}\n\n${safeEsc(trimmed)}</pre>`;
      if (codeStatusEl) codeStatusEl.textContent = "Syntax error — inspect Mermaid Code tab";
    }
  }

  function renderHistory() {
    if (!recentListEl) return;
    if (!historyItems.length) {
      recentListEl.innerHTML = `<p class="diagram-history-empty">No recent diagrams yet.</p>`;
      return;
    }
    recentListEl.innerHTML = historyItems
      .map(
        (item) => `
        <div class="diagram-history-item" data-diagram-id="${safeEsc(item.id)}">
          <button type="button" class="diagram-history-open">
            <strong>${safeEsc(item.title || "Untitled Diagram")}</strong>
            <small>${safeEsc(item.diagramType || "flowchart")} • ${new Date(item.createdAt).toLocaleDateString()}</small>
          </button>
          <button type="button" class="ghost-btn-xs diagram-history-del" data-del-diagram="${safeEsc(item.id)}" title="Delete">✕</button>
        </div>`
      )
      .join("");

    recentListEl.querySelectorAll(".diagram-history-item").forEach((row) => {
      const id = row.dataset.diagramId;
      row.querySelector(".diagram-history-open")?.addEventListener("click", async () => {
        const found = historyItems.find((h) => h.id === id);
        if (!found) return;
        if (typeEl && found.diagramType) typeEl.value = found.diagramType;
        if (promptEl && found.prompt) promptEl.value = found.prompt;
        if (themeEl && found.theme) themeEl.value = found.theme;
        lastMermaidCode = found.mermaid;
        currentZoom = 1;
        switchViewTab("visual");
        await renderMermaid(lastMermaidCode);
      });
      row.querySelector("[data-del-diagram]")?.addEventListener("click", (e) => {
        e.stopPropagation();
        historyItems = historyItems.filter((h) => h.id !== id);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
        renderHistory();
      });
    });
  }

  function saveToHistory(promptText, diagramType, mermaidCode) {
    const entry = {
      id: `dgm_${Date.now()}`,
      title: promptText.replace(/\s+/g, " ").slice(0, 46),
      prompt: promptText,
      diagramType,
      theme: themeEl?.value || "default",
      mermaid: mermaidCode,
      createdAt: Date.now()
    };
    historyItems = [entry, ...historyItems.filter((h) => h.mermaid !== mermaidCode)].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyItems));
    renderHistory();
  }

  async function requestDiagram(promptText, useCurrentAsBase = false) {
    if (!promptText) return;
    const activeBtn = useCurrentAsBase ? refineBtn : generateBtn;
    const origLabel = activeBtn?.textContent || "";
    if (activeBtn) {
      activeBtn.disabled = true;
      activeBtn.textContent = useCurrentAsBase ? "Updating..." : "✨ Rendering...";
    }
    if (stageEl && !useCurrentAsBase) {
      stageEl.innerHTML = `<p style="color:#64748b;">Designing interactive diagram...</p>`;
    }
    try {
      const payload = {
        action: "diagram",
        prompt: promptText,
        diagramType: typeEl?.value || "flowchart"
      };
      if (useCurrentAsBase && lastMermaidCode) {
        payload.currentMermaid = lastMermaidCode;
      }
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.ai, payload);
      if (res?.mermaid) {
        lastMermaidCode = res.mermaid;
        currentZoom = 1;
        switchViewTab("visual");
        await renderMermaid(lastMermaidCode);
        saveToHistory(promptText, payload.diagramType, lastMermaidCode);
        window.NOVA_INSIGHTS?.recordActivity?.(1);
        if (useCurrentAsBase && refineInput) refineInput.value = "";
      }
    } catch (err) {
      if (stageEl) {
        stageEl.innerHTML = `<p style="color:#ef4444;">Failed: ${safeEsc(err.message)}</p>`;
      }
    } finally {
      if (activeBtn) {
        activeBtn.disabled = false;
        activeBtn.textContent = origLabel;
      }
    }
  }

  // ── High-Resolution Original Aspect-Ratio Rasterizer & Pure-JS PDF Builder ─
  function extractSvgDimensions(svgEl) {
    const vb = svgEl.viewBox?.baseVal;
    if (vb && vb.width > 10 && vb.height > 10) {
      return { width: vb.width, height: vb.height, minX: vb.x || 0, minY: vb.y || 0 };
    }
    const attrW = parseFloat(svgEl.getAttribute("width") || "0");
    const attrH = parseFloat(svgEl.getAttribute("height") || "0");
    if (attrW > 10 && attrH > 10) {
      return { width: attrW, height: attrH, minX: 0, minY: 0 };
    }
    const rect = svgEl.getBoundingClientRect();
    return {
      width: Math.max(rect.width || 800, 300),
      height: Math.max(rect.height || 500, 200),
      minX: 0,
      minY: 0
    };
  }

  function convertForeignObjectsToNativeText(svgClone) {
    const fos = [...svgClone.querySelectorAll("foreignObject")];
    fos.forEach((fo) => {
      const text = (fo.textContent || "").replace(/\s+/g, " ").trim();
      const x = parseFloat(fo.getAttribute("x") || "0");
      const y = parseFloat(fo.getAttribute("y") || "0");
      const w = parseFloat(fo.getAttribute("width") || "120");
      const h = parseFloat(fo.getAttribute("height") || "32");
      const ns = "http://www.w3.org/2000/svg";
      const txtEl = document.createElementNS(ns, "text");
      txtEl.setAttribute("x", String(x + w / 2));
      txtEl.setAttribute("y", String(y + h / 2));
      txtEl.setAttribute("text-anchor", "middle");
      txtEl.setAttribute("dominant-baseline", "central");
      txtEl.setAttribute("font-family", "Inter, Arial, sans-serif");
      txtEl.setAttribute("font-size", "13");
      txtEl.setAttribute("font-weight", "600");
      const insideEl = fo.querySelector("span, div, p");
      const computedColor = insideEl?.style?.color || (themeEl?.value === "dark" ? "#f8fafc" : "#0f172a");
      txtEl.setAttribute("fill", computedColor);
      txtEl.textContent = text;
      fo.parentNode?.replaceChild(txtEl, fo);
    });
  }

  function serializeExportSvg(forceStripForeignObjects = false) {
    const liveSvg = stageEl?.querySelector("svg");
    if (!liveSvg) return null;

    const dims = extractSvgDimensions(liveSvg);
    const clone = liveSvg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    clone.setAttribute("viewBox", `${dims.minX} ${dims.minY} ${dims.width} ${dims.height}`);
    clone.setAttribute("width", String(Math.ceil(dims.width)));
    clone.setAttribute("height", String(Math.ceil(dims.height)));
    clone.style.maxWidth = "none";
    clone.style.transform = "none";

    if (forceStripForeignObjects || clone.querySelector("foreignObject")) {
      convertForeignObjectsToNativeText(clone);
    }

    const xml = new XMLSerializer().serializeToString(clone);
    return { xml, dims };
  }

  function getExportBackgroundColor() {
    const bgMode = bgEl?.value || "light";
    if (bgMode === "theme" && themeEl?.value === "dark") {
      return "#0b1120";
    }
    return "#ffffff";
  }

  async function renderDiagramToHighResCanvas() {
    const serialized = serializeExportSvg(true);
    if (!serialized) throw new Error("No diagram rendered yet.");
    const { xml, dims } = serialized;

    const loadSvgImage = (svgXml) =>
      new Promise((resolve, reject) => {
        const encoded = btoa(unescape(encodeURIComponent(svgXml)));
        const dataUrl = `data:image/svg+xml;base64,${encoded}`;
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Could not rasterize SVG diagram."));
        img.src = dataUrl;
      });

    const img = await loadSvgImage(xml);
    const maxTarget = 2600;
    const minScale = 2.5;
    const scale = Math.max(minScale, Math.min(4, maxTarget / Math.max(dims.width, dims.height)));
    const drawW = Math.round(dims.width * scale);
    const drawH = Math.round(dims.height * scale);
    const pad = Math.round(48 * (scale / 3));

    const canvas = document.createElement("canvas");
    canvas.width = drawW + pad * 2;
    canvas.height = drawH + pad * 2;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = getExportBackgroundColor();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, pad, pad, drawW, drawH);

    // Verify canvas is untainted
    canvas.toDataURL("image/png");
    return canvas;
  }

  function buildPdfBlobFromCanvas(canvas) {
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.96);
    const base64 = jpegDataUrl.split(",")[1];
    const binStr = atob(base64);
    const jpegBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) {
      jpegBytes[i] = binStr.charCodeAt(i);
    }

    // Match exact diagram aspect ratio inside clean printable PDF dimensions (in pt)
    const maxPt = 1100;
    const ptScale = Math.min(0.6, maxPt / Math.max(canvas.width, canvas.height));
    const pageW = Math.max(360, Math.round(canvas.width * ptScale));
    const pageH = Math.max(240, Math.round(canvas.height * ptScale));

    const enc = new TextEncoder();
    const parts = [];
    const offsets = [];
    let byteLen = 0;

    const pushBytes = (bytes) => {
      parts.push(bytes);
      byteLen += bytes.length;
    };
    const pushStr = (s) => pushBytes(enc.encode(s));

    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

    const addObj = (id, headerStr, binaryStream = null, footerStr = "") => {
      offsets[id] = byteLen;
      pushStr(`${id} 0 obj\n${headerStr}`);
      if (binaryStream) pushBytes(binaryStream);
      pushStr(`${footerStr}\nendobj\n`);
    };

    addObj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    addObj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    addObj(
      3,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
    );
    addObj(
      4,
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
      jpegBytes,
      "\nendstream"
    );

    const contentCmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    addObj(5, `<< /Length ${contentCmd.length} >>\nstream\n${contentCmd}endstream`);

    const xrefPos = byteLen;
    pushStr(`xref\n0 6\n0000000000 65535 f \n`);
    for (let id = 1; id <= 5; id++) {
      pushStr(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(parts, { type: "application/pdf" });
  }

  function triggerDownload(blobOrUrl, filename) {
    const a = document.createElement("a");
    a.href = typeof blobOrUrl === "string" ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof blobOrUrl !== "string") {
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }
  }

  // ── Event Bindings ───────────────────────────────────────────────────────
  generateBtn?.addEventListener("click", () => {
    const prompt = promptEl?.value.trim();
    if (!prompt) {
      promptEl?.focus();
      return;
    }
    requestDiagram(prompt, false);
  });

  refineBtn?.addEventListener("click", () => {
    const instruction = refineInput?.value.trim();
    if (!instruction) {
      refineInput?.focus();
      return;
    }
    requestDiagram(instruction, true);
  });

  refineInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      refineBtn?.click();
    }
  });

  themeEl?.addEventListener("change", () => {
    if (lastMermaidCode) renderMermaid(lastMermaidCode);
  });

  templatesBar?.querySelectorAll("[data-tpl-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tplType = btn.dataset.tplType || "flowchart";
      const tplPrompt = btn.dataset.tplPrompt || "";
      if (typeEl) typeEl.value = tplType;
      if (promptEl) promptEl.value = tplPrompt;
      requestDiagram(tplPrompt, false);
    });
  });

  tabVisualBtn?.addEventListener("click", () => switchViewTab("visual"));
  tabCodeBtn?.addEventListener("click", () => switchViewTab("code"));

  renderCodeBtn?.addEventListener("click", () => {
    const edited = codeEditorEl?.value.trim();
    if (!edited) return;
    lastMermaidCode = edited;
    switchViewTab("visual");
    renderMermaid(lastMermaidCode);
  });

  zoomOutBtn?.addEventListener("click", () => {
    currentZoom = Math.max(0.4, Number((currentZoom - 0.15).toFixed(2)));
    applyZoom();
  });
  zoomInBtn?.addEventListener("click", () => {
    currentZoom = Math.min(2.2, Number((currentZoom + 0.15).toFixed(2)));
    applyZoom();
  });
  zoomResetBtn?.addEventListener("click", () => {
    currentZoom = 1;
    applyZoom();
  });
  fullscreenBtn?.addEventListener("click", () => {
    const expanded = canvasCard?.classList.toggle("fullscreen");
    if (fullscreenBtn) fullscreenBtn.textContent = expanded ? "🗗" : "⛶";
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && canvasCard?.classList.contains("fullscreen")) {
      canvasCard.classList.remove("fullscreen");
      if (fullscreenBtn) fullscreenBtn.textContent = "⛶";
    }
  });

  clearHistoryBtn?.addEventListener("click", () => {
    historyItems = [];
    localStorage.setItem(HISTORY_KEY, "[]");
    renderHistory();
  });

  copyBtn?.addEventListener("click", async () => {
    if (!lastMermaidCode) return;
    await navigator.clipboard?.writeText(lastMermaidCode).catch(() => {});
    const prev = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = prev || "Copy Code"), 1400);
  });

  svgBtn?.addEventListener("click", () => {
    const serialized = serializeExportSvg(false);
    if (!serialized) return;
    const blob = new Blob([serialized.xml], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `nova-diagram-${Date.now()}.svg`);
  });

  pngBtn?.addEventListener("click", async () => {
    if (!lastSvgMarkup) return;
    const orig = pngBtn.textContent;
    pngBtn.disabled = true;
    pngBtn.textContent = "Exporting...";
    try {
      const canvas = await renderDiagramToHighResCanvas();
      canvas.toBlob((blob) => {
        if (blob) triggerDownload(blob, `nova-diagram-${Date.now()}.png`);
      }, "image/png");
    } catch (err) {
      alert(`PNG Export failed: ${err.message}`);
    } finally {
      pngBtn.disabled = false;
      pngBtn.textContent = orig || "⬇ PNG (HD)";
    }
  });

  pdfBtn?.addEventListener("click", async () => {
    if (!lastSvgMarkup) return;
    const orig = pdfBtn.textContent;
    pdfBtn.disabled = true;
    pdfBtn.textContent = "Building PDF...";
    try {
      const canvas = await renderDiagramToHighResCanvas();
      const pdfBlob = buildPdfBlobFromCanvas(canvas);
      triggerDownload(pdfBlob, `nova-diagram-${Date.now()}.pdf`);
    } catch (err) {
      alert(`PDF Export failed: ${err.message}`);
    } finally {
      pdfBtn.disabled = false;
      pdfBtn.textContent = orig || "⬇ Download PDF";
    }
  });

  // Expose helper safely for verification & external calls
  window.NOVA_DIAGRAMS = {
    renderMermaid,
    renderDiagramToHighResCanvas,
    buildPdfBlobFromCanvas
  };

  renderHistory();
})();
