// Wave 3: Deep Work Pomodoro Timer + Web Audio Procedural Ambient Soundscape
(function () {
  const displayEl = document.getElementById("focusTimerDisplay");
  const startBtn = document.getElementById("focusStartBtn");
  const resetBtn = document.getElementById("focusResetBtn");
  const audioSelect = document.getElementById("ambientAudioSelect");
  const statsLabel = document.getElementById("focusStatsLabel");
  const presetBtns = document.querySelectorAll("[data-focus-mins]");

  let baseMinutes = 25;
  let remainingSeconds = 25 * 60;
  let intervalId = null;
  let audioCtx = null;
  let activeNodes = [];

  function stopAmbient() {
    activeNodes.forEach((n) => {
      try { n.stop?.(); } catch {}
      try { n.disconnect?.(); } catch {}
    });
    activeNodes = [];
  }

  function startAmbient(mode) {
    stopAmbient();
    if (!mode || mode === "none") return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    if (mode === "rain" || mode === "brown") {
      const bufferSize = audioCtx.sampleRate * 2;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = buffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        output[i] = mode === "brown" ? lastOut * 2.5 : (white * 0.25 + lastOut * 1.4);
      }
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = mode === "rain" ? 1100 : 420;

      const gain = audioCtx.createGain();
      gain.gain.value = 0.22;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      source.start();
      activeNodes.push(source, filter, gain);
    } else if (mode === "lofi") {
      [174.61, 220.0, 261.63, 329.63].forEach((freq) => {
        const osc = audioCtx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const gain = audioCtx.createGain();
        gain.gain.value = 0.03;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        activeNodes.push(osc, gain);
      });
    }
  }

  function updateDisplay() {
    if (!displayEl) return;
    const mins = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    displayEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateStats() {
    if (!statsLabel) return;
    const totalMins = Number(localStorage.getItem("novaFocusMinutesTotal") || 0);
    const sessions = Number(localStorage.getItem("novaFocusSessionsTotal") || 0);
    statsLabel.textContent = `${sessions} sessions • ${totalMins}m today`;
  }

  function stopTimer() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (startBtn) startBtn.textContent = "▶ Start Focus";
    stopAmbient();
  }

  startBtn?.addEventListener("click", () => {
    if (intervalId) {
      stopTimer();
      return;
    }
    startAmbient(audioSelect?.value || "none");
    startBtn.textContent = "⏸ Pause Focus";
    intervalId = setInterval(() => {
      if (remainingSeconds <= 1) {
        stopTimer();
        remainingSeconds = baseMinutes * 60;
        updateDisplay();
        const prevSess = Number(localStorage.getItem("novaFocusSessionsTotal") || 0);
        localStorage.setItem("novaFocusSessionsTotal", String(prevSess + 1));
        window.NOVA_INSIGHTS?.addFocusMinutes?.(baseMinutes);
        updateStats();
        return;
      }
      remainingSeconds -= 1;
      updateDisplay();
    }, 1000);
  });

  resetBtn?.addEventListener("click", () => {
    stopTimer();
    remainingSeconds = baseMinutes * 60;
    updateDisplay();
  });

  audioSelect?.addEventListener("change", () => {
    if (intervalId) startAmbient(audioSelect.value);
  });

  presetBtns.forEach((b) => {
    b.addEventListener("click", () => {
      presetBtns.forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      baseMinutes = Number(b.dataset.focusMins || 25);
      stopTimer();
      remainingSeconds = baseMinutes * 60;
      updateDisplay();
    });
  });

  updateDisplay();
  updateStats();
})();
