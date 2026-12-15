// Wave 2: Workspace Knowledge Vault (RAG Lite)
(function () {
  const STORAGE_KEY = "novaKnowledgeDocs";
  const toggleBtn = document.getElementById("knowledgeToggleBtn");
  const titleInput = document.getElementById("knowledgeTitleInput");
  const contentInput = document.getElementById("knowledgeContentInput");
  const fileInput = document.getElementById("knowledgeFileInput");
  const uploadBtn = document.getElementById("uploadKnowledgeFileBtn");
  const saveBtn = document.getElementById("saveKnowledgeDocBtn");
  const listEl = document.getElementById("knowledgeDocsList");
  const countEl = document.getElementById("knowledgeDocCount");

  let useKnowledge = false;
  let docs = [];
  try {
    docs = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {}

  toggleBtn?.addEventListener("click", () => {
    useKnowledge = !useKnowledge;
    toggleBtn.classList.toggle("active", useKnowledge);
    toggleBtn.setAttribute("aria-pressed", String(useKnowledge));
  });

  function renderDocs() {
    if (countEl) countEl.textContent = `${docs.length} Doc${docs.length === 1 ? "" : "s"}`;
    if (!listEl) return;
    if (docs.length === 0) {
      listEl.innerHTML = `<p class="greeting-subtitle">No documents indexed yet. Add documentation or study notes to ground NOVA's answers.</p>`;
      return;
    }
    const esc = window.NOVA_APP.escapeHtml;
    listEl.innerHTML = docs
      .map(
        (d) => `
      <div class="knowledge-doc-item">
        <div>
          <strong>${esc(d.title)}</strong>
          <div style="font-size:0.76rem;color:var(--text-muted);">${Math.ceil((d.content || "").length / 100) / 10} KB</div>
        </div>
        <button type="button" class="ghost-btn-xs" data-del-doc="${esc(d.id)}" title="Remove document">Delete</button>
      </div>`
      )
      .join("");

    listEl.querySelectorAll("[data-del-doc]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delDoc;
        docs = docs.filter((d) => d.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
        renderDocs();
        if (window.state?.authToken) {
          window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
            action: "knowledge",
            subAction: "delete",
            id
          }).catch(() => {});
        }
      });
    });
  }

  uploadBtn?.addEventListener("click", () => fileInput?.click());

  fileInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024) {
      alert("Knowledge Vault documents must be under 50KB.");
      fileInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (titleInput && !titleInput.value.trim()) titleInput.value = file.name;
      if (contentInput) contentInput.value = String(reader.result || "").slice(0, 50000);
    };
    reader.readAsText(file);
    fileInput.value = "";
  });

  saveBtn?.addEventListener("click", async () => {
    const title = titleInput?.value.trim() || "Untitled Reference";
    const content = contentInput?.value.trim();
    if (!content) return;

    const doc = {
      id: `doc_${Date.now()}`,
      title: title.slice(0, 160),
      content: content.slice(0, 50000),
      createdAt: new Date().toISOString()
    };

    docs.unshift(doc);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    if (titleInput) titleInput.value = "";
    if (contentInput) contentInput.value = "";
    renderDocs();

    if (window.state?.authToken) {
      try {
        await window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
          action: "knowledge",
          subAction: "upsert",
          doc
        });
      } catch {}
    }
  });

  async function syncFromCloud() {
    if (!window.state?.authToken) return;
    try {
      const res = await fetch(`${window.NOVA_BACKEND_BASE_URL || ""}/api/sync?action=knowledge`, {
        headers: { Authorization: `Bearer ${window.state.authToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.docs) && data.docs.length > 0) {
        docs = data.docs;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
        renderDocs();
      }
    } catch {}
  }

  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevExtra = hooks.getExtraPayload;
  hooks.getExtraPayload = () => ({
    ...(prevExtra ? prevExtra() : {}),
    useKnowledge,
    knowledgeDocs: useKnowledge && !window.state?.authToken ? docs.slice(0, 6) : []
  });

  renderDocs();
  setTimeout(syncFromCloud, 900);
})();
