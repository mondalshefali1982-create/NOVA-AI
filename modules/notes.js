// Wave 3: Smart Notes Workspace with Inline AI Assist
(function () {
  const STORAGE_KEY = "novaSmartNotes";
  const listEl = document.getElementById("notesList");
  const searchInput = document.getElementById("noteSearchInput");
  const newBtn = document.getElementById("newNoteBtn");
  const saveBtn = document.getElementById("saveNoteBtn");
  const deleteBtn = document.getElementById("deleteNoteBtn");
  const titleInput = document.getElementById("noteTitleInput");
  const contentInput = document.getElementById("noteContentInput");
  const statusEl = document.getElementById("noteAiStatus");
  const assistBtns = document.querySelectorAll("[data-note-assist]");

  let notes = [];
  try {
    notes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {}
  let activeNoteId = notes[0]?.id || "";

  function getActiveNote() {
    return notes.find((n) => n.id === activeNoteId) || null;
  }

  function renderNotes() {
    if (!listEl) return;
    const q = (searchInput?.value || "").toLowerCase();
    const filtered = notes.filter(
      (n) => (n.title || "").toLowerCase().includes(q) || (n.content || "").toLowerCase().includes(q)
    );
    const esc = window.NOVA_APP.escapeHtml;
    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="greeting-subtitle">No notes found. Click + New Note to create one.</p>`;
    } else {
      listEl.innerHTML = filtered
        .map(
          (n) => `
        <div class="note-list-item ${n.id === activeNoteId ? "active" : ""}" data-note-id="${esc(n.id)}">
          <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <strong>${esc(n.title || "Untitled Note")}</strong>
          </div>
          <small style="color:var(--text-muted);">${new Date(n.updatedAt || Date.now()).toLocaleDateString()}</small>
        </div>`
        )
        .join("");

      listEl.querySelectorAll("[data-note-id]").forEach((el) => {
        el.addEventListener("click", () => {
          activeNoteId = el.dataset.noteId;
          loadActiveNote();
          renderNotes();
        });
      });
    }
  }

  function loadActiveNote() {
    const note = getActiveNote();
    if (titleInput) titleInput.value = note?.title || "";
    if (contentInput) contentInput.value = note?.content || "";
  }

  async function saveCurrentNote() {
    const title = titleInput?.value.trim() || "Untitled Note";
    const content = contentInput?.value || "";
    let note = getActiveNote();
    if (!note) {
      note = {
        id: `note_${Date.now()}`,
        title,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      notes.unshift(note);
      activeNoteId = note.id;
    } else {
      note.title = title;
      note.content = content;
      note.updatedAt = new Date().toISOString();
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    renderNotes();
    if (statusEl) statusEl.textContent = `Saved at ${new Date().toLocaleTimeString()}`;

    if (window.state?.authToken) {
      window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
        action: "note",
        subAction: "upsert",
        note
      }).catch(() => {});
    }
  }

  newBtn?.addEventListener("click", () => {
    const note = {
      id: `note_${Date.now()}`,
      title: "New Note",
      content: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    notes.unshift(note);
    activeNoteId = note.id;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    loadActiveNote();
    renderNotes();
    titleInput?.focus();
  });

  saveBtn?.addEventListener("click", saveCurrentNote);
  searchInput?.addEventListener("input", renderNotes);

  deleteBtn?.addEventListener("click", () => {
    if (!activeNoteId) return;
    const delId = activeNoteId;
    notes = notes.filter((n) => n.id !== delId);
    activeNoteId = notes[0]?.id || "";
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    loadActiveNote();
    renderNotes();
    if (window.state?.authToken) {
      window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
        action: "note",
        subAction: "delete",
        id: delId
      }).catch(() => {});
    }
  });

  assistBtns.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mode = btn.dataset.noteAssist;
      const content = contentInput?.value.trim();
      if (!content) {
        contentInput?.focus();
        return;
      }
      if (statusEl) statusEl.textContent = `AI running (${mode})...`;
      btn.disabled = true;
      try {
        const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.ai, {
          action: "note_assist",
          mode,
          content
        });
        if (res?.text && contentInput) {
          contentInput.value = mode === "fix" || mode === "expand"
            ? res.text
            : `${content}\n\n---\n### AI ${mode.toUpperCase()}\n${res.text}`;
          await saveCurrentNote();
          if (statusEl) statusEl.textContent = `AI ${mode} applied & saved!`;
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = `AI assist error: ${err.message}`;
      } finally {
        btn.disabled = false;
      }
    });
  });

  async function syncFromCloud() {
    if (!window.state?.authToken) return;
    try {
      const res = await fetch(`${window.NOVA_BACKEND_BASE_URL || ""}/api/sync?action=note`, {
        headers: { Authorization: `Bearer ${window.state.authToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.notes) && data.notes.length > 0) {
        notes = data.notes;
        activeNoteId = notes[0]?.id || "";
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
        loadActiveNote();
        renderNotes();
      }
    } catch {}
  }

  loadActiveNote();
  renderNotes();
  setTimeout(syncFromCloud, 1000);
})();
