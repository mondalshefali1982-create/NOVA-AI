// Wave 3: Voice-to-Tasks & Meeting Note Summarizer
(function () {
  const recordBtn = document.getElementById("voiceRecordNoteBtn");
  const summarizeBtn = document.getElementById("voiceSummarizeBtn");
  const transcriptInput = document.getElementById("voiceTranscriptInput");
  const resultEl = document.getElementById("voiceSummaryResult");

  let noteRec = null;
  let isRecording = false;

  recordBtn?.addEventListener("click", () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Speech dictation is not supported in this browser. Paste your voice note below instead!");
      return;
    }

    if (isRecording && noteRec) {
      noteRec.stop();
      return;
    }

    noteRec = new SpeechRec();
    noteRec.continuous = true;
    noteRec.interimResults = false;
    noteRec.lang = "en-US";

    noteRec.onstart = () => {
      isRecording = true;
      recordBtn.textContent = "⏹ Stop Dictating";
    };
    noteRec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal && transcriptInput) {
          transcriptInput.value = `${transcriptInput.value} ${event.results[i][0].transcript}`.trim();
        }
      }
    };
    noteRec.onend = () => {
      isRecording = false;
      recordBtn.textContent = "🎙️ Dictate Note";
    };
    noteRec.onerror = () => {
      isRecording = false;
      recordBtn.textContent = "🎙️ Dictate Note";
    };

    noteRec.start();
  });

  summarizeBtn?.addEventListener("click", async () => {
    const transcript = transcriptInput?.value.trim();
    if (!transcript) {
      transcriptInput?.focus();
      return;
    }
    summarizeBtn.disabled = true;
    summarizeBtn.textContent = "✨ Extracting...";
    try {
      const data = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.ai, {
        action: "voice_summarize",
        transcript
      });

      const esc = window.NOVA_APP.escapeHtml;
      const items = Array.isArray(data.actionItems) ? data.actionItems : [];
      resultEl.classList.remove("hidden");
      resultEl.innerHTML = `
        <p style="margin:0 0 10px;"><strong>Summary:</strong> ${esc(data.summary || "")}</p>
        ${items.length ? `
          <div style="margin-bottom:10px;">
            <strong>Extracted Tasks (${items.length}):</strong>
            <ul style="margin:6px 0 0 18px;">
              ${items.map((t) => `<li>${esc(t)}</li>`).join("")}
            </ul>
          </div>
          <button type="button" class="btn primary" id="voiceAddTasksConfirmBtn">✅ Add All ${items.length} to Tasks</button>
        ` : `<small>No distinct action items detected.</small>`}
      `;

      document.getElementById("voiceAddTasksConfirmBtn")?.addEventListener("click", (e) => {
        if (!window.state) return;
        items.forEach((text) => {
          window.state.tasks.unshift({
            id: crypto.randomUUID ? crypto.randomUUID() : `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            text: String(text).slice(0, 200),
            completed: false
          });
        });
        window.NOVA_APP.persistTasks();
        window.NOVA_INSIGHTS?.recordActivity?.(items.length);
        e.target.textContent = "✅ Added to Tasks!";
        e.target.disabled = true;
      });
    } catch (err) {
      alert(err.message || "Could not summarize voice note.");
    } finally {
      summarizeBtn.disabled = false;
      summarizeBtn.textContent = "✨ Summarize & Extract Tasks";
    }
  });
})();
