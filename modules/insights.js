// Wave 1: Real Workspace Analytics, Activity Bars & Focus Streak Insights
(function () {
  const ACTIVITY_KEY = "novaDailyActivityLog";
  const FOCUS_MINS_KEY = "novaFocusMinutesTotal";

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadLog() {
    try {
      return JSON.parse(localStorage.getItem(ACTIVITY_KEY)) || {};
    } catch {
      return {};
    }
  }

  function recordActivity(weight = 1) {
    const log = loadLog();
    const key = todayKey();
    log[key] = (log[key] || 0) + weight;
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(log));
    renderInsights();
  }

  function computeStreak(log) {
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 30; i++) {
      const k = cursor.toISOString().slice(0, 10);
      if ((log[k] || 0) > 0) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return Math.max(streak, 1);
  }

  function renderInsights() {
    const barsEl = document.getElementById("insightsBars");
    const daysEl = document.getElementById("insightsDaysRow");
    const streakEl = document.getElementById("insightsStreakBadge");
    const focusLabelEl = document.getElementById("insightsFocusMinsLabel");
    const stackEl = document.getElementById("insightsProgressStack");

    const log = loadLog();
    const s = window.state || {};
    const focusMins = Number(localStorage.getItem(FOCUS_MINS_KEY) || 0);
    const totalTasks = (s.tasks || []).length;
    const doneTasks = (s.tasks || []).filter((t) => t.completed).length;
    const taskRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const studioTotal = (s.websites || []).length + (s.videos || []).length + (s.images || []).length;
    const reqs = s.requestCount || 0;

    if (streakEl) streakEl.textContent = `🔥 ${computeStreak(log)}-Day Streak`;
    if (focusLabelEl) focusLabelEl.textContent = `${focusMins}m Focus`;

    // Build last 7 days dynamic activity bar chart
    if (barsEl && daysEl) {
      const days = [];
      const counts = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const k = d.toISOString().slice(0, 10);
        const val = log[k] || (i === 0 ? Math.max(reqs, 1) : 0);
        days.push(d.toLocaleDateString(undefined, { weekday: "short" }));
        counts.push(val);
      }
      const maxVal = Math.max(...counts, 5);
      barsEl.innerHTML = counts
        .map((val, idx) => {
          const pct = Math.max(12, Math.round((val / maxVal) * 100));
          return `<span style="--h:${pct}%" title="${days[idx]}: ${val} actions"></span>`;
        })
        .join("");
      daysEl.innerHTML = days.map((d) => `<span>${d}</span>`).join("");
    }

    if (stackEl) {
      const focusPct = Math.min(100, Math.max(25, Math.round((focusMins / 120) * 100)));
      const studioPct = Math.min(100, Math.max(10, studioTotal * 15));
      stackEl.innerHTML = `
        <label><span>Focus momentum</span><strong>${focusPct}%</strong><i style="--w:${focusPct}%"></i></label>
        <label><span>Task completion (${doneTasks}/${totalTasks})</span><strong>${taskRate}%</strong><i style="--w:${taskRate}%"></i></label>
        <label><span>Studio assets created</span><strong>${studioTotal}</strong><i style="--w:${studioPct}%"></i></label>
      `;
    }
  }

  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevCounters = hooks.onCountersUpdated;
  hooks.onCountersUpdated = () => {
    if (prevCounters) prevCounters();
    renderInsights();
  };

  window.NOVA_INSIGHTS = {
    render: renderInsights,
    recordActivity,
    addFocusMinutes(mins) {
      const prev = Number(localStorage.getItem(FOCUS_MINS_KEY) || 0);
      localStorage.setItem(FOCUS_MINS_KEY, String(prev + mins));
      recordActivity(2);
    }
  };

  renderInsights();
})();
