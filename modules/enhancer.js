// Wave 1 & 2+: Magic Prompt Enhancer + ChatGPT & Gemini Hybrid Web Search Engine UI
(function () {
  const enhanceChatBtn = document.getElementById("enhanceChatPromptBtn");
  const chatInput = document.getElementById("chatInput");
  const webSearchBtn = document.getElementById("webSearchToggleBtn");
  const sourcesDrawer = document.getElementById("webSourcesDrawer");
  const sourcesBackdrop = document.getElementById("webSourcesBackdrop");
  const sourcesDrawerSubtitle = document.getElementById("sourcesDrawerSubtitle");
  const sourcesDrawerQueries = document.getElementById("sourcesDrawerQueries");
  const sourcesDrawerList = document.getElementById("sourcesDrawerList");
  const closeSourcesDrawerBtn = document.getElementById("closeSourcesDrawerBtn");

  const SEARCH_MODE_KEY = "novaWebSearchMode";
  let webSearchMode = localStorage.getItem(SEARCH_MODE_KEY) || "auto";
  if (!["auto", "on", "off"].includes(webSearchMode)) webSearchMode = "auto";

  function applySearchToggleUI() {
    if (!webSearchBtn) return;
    webSearchBtn.dataset.mode = webSearchMode;
    webSearchBtn.classList.remove("active", "search-auto", "search-off");
    if (webSearchMode === "on") {
      webSearchBtn.classList.add("active");
      webSearchBtn.textContent = "🌐 Web: Always On";
      webSearchBtn.setAttribute("aria-pressed", "true");
    } else if (webSearchMode === "auto") {
      webSearchBtn.classList.add("search-auto");
      webSearchBtn.textContent = "🌐 Web: Auto";
      webSearchBtn.setAttribute("aria-pressed", "true");
    } else {
      webSearchBtn.classList.add("search-off");
      webSearchBtn.textContent = "🌐 Web: Off";
      webSearchBtn.setAttribute("aria-pressed", "false");
    }
  }

  applySearchToggleUI();

  webSearchBtn?.addEventListener("click", () => {
    webSearchMode = webSearchMode === "auto" ? "on" : webSearchMode === "on" ? "off" : "auto";
    localStorage.setItem(SEARCH_MODE_KEY, webSearchMode);
    applySearchToggleUI();
  });

  function detectClientSearchIntent(prompt = "") {
    const q = String(prompt || "").trim();
    if (!q || q.length < 4) return false;
    return /\b(link|links|url|urls|website|websites|web site|official site|official page|homepage|portal|direct link|download link|github|docs|documentation|where can i find|where to find|where to download|latest|today|today'?s|right now|currently|current|recent|recently|news|headline|weather|forecast|price|pricing|cost|stock|bitcoin|crypto|exchange rate|score|match|release date|new version|update|2025|2026|2027|top \d+|best \w+|compare|versus|vs\.?|alternatives?|reviews?|trending)\b/i.test(q);
  }

  // ── Magic Prompt Enhancer ────────────────────────────────────────────────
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

  // ── Utilities: Domain, Safe URLs, Favicons & Floating Hover Preview ──────
  function safeUrl(rawUrl) {
    const u = String(rawUrl || "").trim();
    return /^https?:\/\//i.test(u) ? u : "";
  }

  function extractDomain(url, fallback = "web") {
    try {
      return new URL(url).hostname.replace(/^www\./i, "");
    } catch {
      return String(fallback || "web").replace(/^www\./i, "");
    }
  }

  function getFaviconUrl(source) {
    if (source.favicon && /^https:\/\//i.test(source.favicon)) return source.favicon;
    const domain = source.domain || extractDomain(source.url);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
  }

  function attachFaviconFallbacks(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll("img.source-favicon-img").forEach((img) => {
      if (img.dataset.boundFallback) return;
      img.dataset.boundFallback = "1";
      img.addEventListener("error", () => {
        const badge = document.createElement("span");
        badge.className = "source-favicon-fallback";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = "🌐";
        img.replaceWith(badge);
      });
    });
  }

  let citeTooltipEl = document.getElementById("novaCiteTooltip");
  if (!citeTooltipEl) {
    citeTooltipEl = document.createElement("div");
    citeTooltipEl.id = "novaCiteTooltip";
    citeTooltipEl.className = "nova-cite-tooltip hidden";
    citeTooltipEl.setAttribute("role", "tooltip");
    document.body.appendChild(citeTooltipEl);
  }

  let tooltipHideTimer = null;
  function showCiteTooltip(anchorEl, source) {
    if (!anchorEl || !source || !citeTooltipEl) return;
    clearTimeout(tooltipHideTimer);
    const esc = window.NOVA_APP.escapeHtml;
    const domain = source.domain || extractDomain(source.url);
    const faviconUrl = getFaviconUrl(source);

    citeTooltipEl.innerHTML = `
      <div class="cite-tip-top">
        <img class="source-favicon-img" src="${esc(faviconUrl)}" alt="" width="14" height="14" loading="lazy" />
        <span class="cite-tip-domain">${esc(domain)}</span>
      </div>
      <div class="cite-tip-title">${esc(source.title || domain)}</div>
      ${source.snippet ? `<div class="cite-tip-snippet">${esc(source.snippet)}</div>` : ""}
    `;
    attachFaviconFallbacks(citeTooltipEl);
    citeTooltipEl.classList.remove("hidden");

    const rect = anchorEl.getBoundingClientRect();
    const tipWidth = Math.min(300, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - tipWidth - 12));
    const top = rect.bottom + 8 + 130 > window.innerHeight
      ? Math.max(12, rect.top - citeTooltipEl.offsetHeight - 8)
      : rect.bottom + 8;

    citeTooltipEl.style.left = `${left}px`;
    citeTooltipEl.style.top = `${top}px`;
  }

  function hideCiteTooltip() {
    tooltipHideTimer = setTimeout(() => {
      citeTooltipEl?.classList.add("hidden");
    }, 120);
  }

  // ── Slide-Over Sources Drawer (ChatGPT / Gemini Style) ───────────────────
  function openSourcesDrawer(sources = [], searchMeta = null, highlightIdx = null) {
    if (!sourcesDrawer || !sourcesBackdrop || !sourcesDrawerList) return;
    const esc = window.NOVA_APP.escapeHtml;
    const validSources = sources.filter((s) => safeUrl(s.url));

    if (sourcesDrawerSubtitle) {
      const eng = searchMeta?.engineUsed && searchMeta.engineUsed !== "none" ? ` • ${searchMeta.engineUsed}` : "";
      sourcesDrawerSubtitle.textContent = `${validSources.length} verified source${validSources.length === 1 ? "" : "s"}${eng}`;
    }

    if (sourcesDrawerQueries) {
      const queries = Array.isArray(searchMeta?.queries) ? searchMeta.queries.filter(Boolean) : [];
      if (queries.length > 0) {
        sourcesDrawerQueries.innerHTML = `
          <span class="drawer-queries-label">Searched for</span>
          <div class="drawer-queries-list">
            ${queries.map((q) => `<span class="search-query-chip">🔍 ${esc(q)}</span>`).join("")}
          </div>
        `;
        sourcesDrawerQueries.classList.remove("hidden");
      } else {
        sourcesDrawerQueries.innerHTML = "";
        sourcesDrawerQueries.classList.add("hidden");
      }
    }

    sourcesDrawerList.innerHTML = validSources
      .map((s, idx) => {
        const num = s.index || idx + 1;
        const domain = s.domain || extractDomain(s.url);
        const faviconUrl = getFaviconUrl(s);
        const isHighlighted = highlightIdx && Number(highlightIdx) === Number(num);
        return `
          <a class="drawer-source-card ${isHighlighted ? "highlighted" : ""}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" data-drawer-idx="${num}">
            <div class="drawer-card-top">
              <span class="drawer-card-index">${num}</span>
              <img class="source-favicon-img" src="${esc(faviconUrl)}" alt="" width="16" height="16" loading="lazy" />
              <span class="drawer-card-domain">${esc(domain)}</span>
              <span class="drawer-card-ext" aria-hidden="true">↗</span>
            </div>
            <div class="drawer-card-title">${esc(s.title || domain)}</div>
            ${s.snippet ? `<p class="drawer-card-snippet">${esc(s.snippet)}</p>` : ""}
          </a>
        `;
      })
      .join("");

    attachFaviconFallbacks(sourcesDrawerList);
    sourcesBackdrop.classList.remove("hidden");
    sourcesDrawer.classList.remove("hidden");
    sourcesDrawer.setAttribute("aria-hidden", "false");
    sourcesBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeSourcesDrawer() {
    sourcesDrawer?.classList.add("hidden");
    sourcesBackdrop?.classList.add("hidden");
    sourcesDrawer?.setAttribute("aria-hidden", "true");
    sourcesBackdrop?.setAttribute("aria-hidden", "true");
  }

  closeSourcesDrawerBtn?.addEventListener("click", closeSourcesDrawer);
  sourcesBackdrop?.addEventListener("click", closeSourcesDrawer);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sourcesDrawer && !sourcesDrawer.classList.contains("hidden")) {
      closeSourcesDrawer();
    }
  });

  // ── Inline Citation Pill Replacement Inside AI Text ───────────────────────
  function upgradeInlineCitations(containerEl, sources) {
    if (!containerEl || !sources.length) return;
    const walker = document.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest("pre, code, a, script, style, .web-search-queries-bar, .web-sources-footer")) {
          return NodeFilter.FILTER_REJECT;
        }
        return /\[\d+(?:\s*,\s*\d+)*\]/.test(node.nodeValue || "")
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      }
    });

    const textNodes = [];
    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }

    const esc = window.NOVA_APP.escapeHtml;
    textNodes.forEach((textNode) => {
      const val = textNode.nodeValue || "";
      const regex = /\[(\d+(?:\s*,\s*\d+)*)\]/g;
      let lastIndex = 0;
      let match;
      let hasReplacement = false;
      const frag = document.createDocumentFragment();

      while ((match = regex.exec(val)) !== null) {
        const nums = match[1]
          .split(",")
          .map((n) => parseInt(n.trim(), 10))
          .filter((n) => n >= 1 && n <= sources.length);

        if (nums.length === 0) continue;
        hasReplacement = true;

        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(val.slice(lastIndex, match.index)));
        }

        nums.forEach((n) => {
          const src = sources[n - 1];
          const url = safeUrl(src?.url);
          if (!src || !url) return;
          const domain = src.domain || extractDomain(url);
          const pill = document.createElement("a");
          pill.className = "inline-cite-pill";
          pill.href = url;
          pill.target = "_blank";
          pill.rel = "noopener noreferrer";
          pill.dataset.sourceIdx = String(n);
          pill.setAttribute("aria-label", `Source ${n}: ${src.title || domain}`);
          pill.innerHTML = `<span class="inline-cite-domain">${esc(domain)}</span>`;

          pill.addEventListener("mouseenter", () => showCiteTooltip(pill, src));
          pill.addEventListener("focus", () => showCiteTooltip(pill, src));
          pill.addEventListener("mouseleave", hideCiteTooltip);
          pill.addEventListener("blur", hideCiteTooltip);
          frag.appendChild(pill);
        });

        lastIndex = regex.lastIndex;
      }

      if (hasReplacement) {
        if (lastIndex < val.length) {
          frag.appendChild(document.createTextNode(val.slice(lastIndex)));
        }
        textNode.parentNode?.replaceChild(frag, textNode);
      }
    });
  }

  // ── Hook into NOVA_CHAT_HOOKS (Payload, Typing Status & Response UI) ─────
  const hooks = (window.NOVA_CHAT_HOOKS = window.NOVA_CHAT_HOOKS || {});
  const prevExtra = hooks.getExtraPayload;
  hooks.getExtraPayload = () => ({
    ...(prevExtra ? prevExtra() : {}),
    webSearch: webSearchMode === "on",
    webSearchMode
  });

  const prevStatus = hooks.getStatusSequence;
  hooks.getStatusSequence = (prompt, hasAttachments) => {
    if (!hasAttachments && (webSearchMode === "on" || (webSearchMode === "auto" && detectClientSearchIntent(prompt)))) {
      return [
        "Searching the web...",
        "Reading live sources & links...",
        "Synthesizing grounded answer...",
        "Formatting inline citations..."
      ];
    }
    return prevStatus ? prevStatus(prompt, hasAttachments) : null;
  };

  const prevResponse = hooks.onChatResponse;
  hooks.onChatResponse = (aiMessageEl, responseObj) => {
    if (prevResponse) prevResponse(aiMessageEl, responseObj);
    const sources = (Array.isArray(responseObj?.sources) ? responseObj.sources : [])
      .filter((s) => safeUrl(s.url));
    const searchMeta = responseObj?.searchMeta || null;
    if (!sources.length || !aiMessageEl) return;

    const esc = window.NOVA_APP.escapeHtml;

    // 1. Clean previous search bars if re-rendered
    aiMessageEl.querySelectorAll(".web-search-queries-bar, .web-sources-footer, .web-citations-bar").forEach((el) => el.remove());

    // 2. Gemini-style Top Search Chips Bar ("Searched web • query")
    const queries = Array.isArray(searchMeta?.queries) ? searchMeta.queries.filter(Boolean) : [];
    if (queries.length > 0) {
      const qBar = document.createElement("div");
      qBar.className = "web-search-queries-bar";
      qBar.innerHTML = `
        <span class="search-meta-badge">🌐 Web Grounded</span>
        ${queries.map((q) => `<span class="search-query-chip" title="Web query executed">🔍 ${esc(q)}</span>`).join("")}
      `;
      aiMessageEl.prepend(qBar);
    }

    // 3. Upgrade inline [1], [2] references into interactive ChatGPT-style domain pills
    upgradeInlineCitations(aiMessageEl, sources);

    // 4. ChatGPT Stacked-Favicon "Sources (N)" Trigger + Quick Link Pills Footer
    const footer = document.createElement("div");
    footer.className = "web-sources-footer";

    const stackedFaviconsHtml = sources
      .slice(0, 4)
      .map((s) => {
        const fav = getFaviconUrl(s);
        return `<span class="stacked-favicon-wrap"><img class="source-favicon-img" src="${esc(fav)}" alt="" width="16" height="16" loading="lazy" /></span>`;
      })
      .join("");

    const quickPillsHtml = sources
      .slice(0, 4)
      .map((s, idx) => {
        const num = s.index || idx + 1;
        const domain = s.domain || extractDomain(s.url);
        const fav = getFaviconUrl(s);
        return `
          <a class="citation-chip" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)} — ${esc(s.snippet || domain)}">
            <img class="source-favicon-img" src="${esc(fav)}" alt="" width="13" height="13" loading="lazy" />
            <span class="citation-chip-title">${esc(s.title || domain)}</span>
            <span class="citation-chip-num">[${num}]</span>
          </a>`;
      })
      .join("");

    footer.innerHTML = `
      <div class="sources-footer-row">
        <button type="button" class="sources-drawer-trigger" aria-label="Open all ${sources.length} web sources">
          <span class="stacked-favicons">${stackedFaviconsHtml}</span>
          <span class="sources-trigger-label">Sources (${sources.length})</span>
          <span class="sources-trigger-arrow" aria-hidden="true">›</span>
        </button>
        <div class="web-citations-bar">${quickPillsHtml}</div>
      </div>
    `;

    attachFaviconFallbacks(footer);
    footer.querySelector(".sources-drawer-trigger")?.addEventListener("click", () => {
      openSourcesDrawer(sources, searchMeta);
    });

    aiMessageEl.appendChild(footer);
  };
})();
