// Wave 3: AI Diagram & Flowchart Studio (Mermaid + SVG/PNG Export)
(function () {
  const typeEl = document.getElementById("diagramType");
  const promptEl = document.getElementById("diagramPrompt");
  const generateBtn = document.getElementById("generateDiagramBtn");
  const stageEl = document.getElementById("diagramOutputStage");
  const copyBtn = document.getElementById("copyDiagramBtn");
  const svgBtn = document.getElementById("downloadDiagramSvgBtn");
  const pngBtn = document.getElementById("downloadDiagramPngBtn");

  let lastMermaidCode = "";
  let lastSvgMarkup = "";

  async function renderMermaid(code) {
    if (!stageEl) return;
    if (!window.mermaid) {
      stageEl.textContent = code;
      return;
    }
    window.mermaid.initialize({ startOnLoad: false, theme: "default", securityLevel: "strict" });
    try {
      const { svg } = await window.mermaid.render("nova_studio_mmd_" + Date.now(), code);
      lastSvgMarkup = svg;
      stageEl.innerHTML = svg;
      if (copyBtn) copyBtn.disabled = false;
      if (svgBtn) svgBtn.disabled = false;
      if (pngBtn) pngBtn.disabled = false;
    } catch (err) {
      stageEl.innerHTML = `<pre style="white-space:pre-wrap;color:#0f172a;font-size:0.82rem;">${window.NOVA_APP.escapeHtml(code)}</pre>`;
    }
  }

  generateBtn?.addEventListener("click", async () => {
    const prompt = promptEl?.value.trim();
    if (!prompt) {
      promptEl?.focus();
      return;
    }
    generateBtn.disabled = true;
    generateBtn.textContent = "✨ Rendering Diagram...";
    if (stageEl) stageEl.innerHTML = `<p style="color:#64748b;">Designing Mermaid architecture...</p>`;
    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.ai, {
        action: "diagram",
        prompt,
        diagramType: typeEl?.value || "flowchart"
      });
      if (res?.mermaid) {
        lastMermaidCode = res.mermaid;
        await renderMermaid(lastMermaidCode);
        window.NOVA_INSIGHTS?.recordActivity?.(1);
      }
    } catch (err) {
      if (stageEl) stageEl.innerHTML = `<p style="color:#ef4444;">Failed: ${window.NOVA_APP.escapeHtml(err.message)}</p>`;
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = "✨ Generate Diagram";
    }
  });

  copyBtn?.addEventListener("click", async () => {
    if (!lastMermaidCode) return;
    await navigator.clipboard?.writeText(lastMermaidCode).catch(() => {});
    copyBtn.textContent = "Copied!";
    setTimeout(() => (copyBtn.textContent = "Copy"), 1400);
  });

  svgBtn?.addEventListener("click", () => {
    if (!lastSvgMarkup) return;
    const blob = new Blob([lastSvgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nova-diagram-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  });

  pngBtn?.addEventListener("click", () => {
    if (!lastSvgMarkup) return;
    const svgBlob = new Blob([lastSvgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(img.width * 2, 1200);
      canvas.height = Math.max(img.height * 2, 800);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `nova-diagram-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
})();
