/**
 * Smart Zero-Key & API-Key Live Web Search Engine (SSRF-Safe)
 * Mirrors ChatGPT Search & Gemini Grounding:
 * - Intent detection (auto-search for real-time facts, news, tools, and link requests)
 * - Clean conversational query rewriting
 * - Multi-provider priority: Tavily -> Serper -> DuckDuckGo (IA Official Results + HTML) + Wikipedia
 * - Normalized domains, favicons, snippets, and index numbering
 */

const ALLOWED_SEARCH_HOSTS = new Set([
  "api.tavily.com",
  "google.serper.dev",
  "api.duckduckgo.com",
  "html.duckduckgo.com",
  "en.wikipedia.org"
]);

async function safeSearchFetch(url, options = {}, timeoutMs = 5000) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || !ALLOWED_SEARCH_HOSTS.has(parsed.hostname)) {
    throw new Error(`Blocked disallowed search host: ${parsed.hostname}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": "NOVA-AI-Search/2.0 (+https://nova-ai-rohann.vercel.app)",
        ...(options.headers || {})
      }
    });
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(str = "") {
  return String(str)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function hasLinkDemand(message = "") {
  const q = String(message || "").trim();
  if (!q) return false;
  return /\b(link|links|url|urls|website|websites|web site|web-site|official site|official page|homepage|home page|portal|direct link|download link|github|repository|repo|docs|documentation|where can i find|where to find|where to download|where to buy|send me the|give me the .* (site|link|page)|with links|visit)\b/i.test(q);
}

function detectWebSearchIntent(message = "") {
  const q = String(message || "").trim();
  if (!q || q.length < 4) return false;

  if (hasLinkDemand(q)) return true;

  // Real-time, news, pricing, live events, temporal queries, comparisons & recommendations
  const realtimePattern = /\b(latest|today|today'?s|right now|currently|current|recent|recently|breaking|news|headline|headlines|weather|forecast|temperature|price|pricing|cost|stock|share price|bitcoin|crypto|exchange rate|score|match|standings|schedule|release date|new version|changelog|update|updates|2024|2025|2026|2027|this week|this month|this year|who won|who is the ceo|president of|prime minister of|top \d+|best \w+|compare|versus|vs\.?|alternatives?|reviews?|trending|live status|is .* down)\b/i;
  if (realtimePattern.test(q)) return true;

  // Fact-seeking questions about real-world entities / current events / web products
  const factPattern = /^(who is|what is the latest|when is|when did|where is|how much does|which website|what are the top|what are the best)\b/i;
  if (factPattern.test(q)) return true;

  return false;
}

function buildSearchQueries(rawQuery = "") {
  const cleaned = String(rawQuery || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/^\s*(?:hey nova|hi nova|nova|please|can you|could you|would you|i want you to|tell me|give me|find me|send me|show me|provide|share)\b[\s,:-]*/i, "")
    .replace(/^\s*(?:the\s+)?(?:(?:official|direct|web|home|main)\s+)*(?:(?:website|web\s*site|site|page|url|link|portal|download)s?\s+)+(?:for|of|to)\s+/i, "")
    .replace(/\b(?:with clickable links?|with official links?|with links?|and give links?|and links?|please)\b/gi, " ")
    .replace(/[?!.]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const base = (cleaned || String(rawQuery || "").trim()).slice(0, 160);
  if (!base) return [];

  const linkDemand = hasLinkDemand(rawQuery);

  // Split multi-entity comparison/link prompts like "Python and TypeScript" into crisp individual queries
  const pairMatch = base.match(/^([a-zA-Z0-9 .+#_-]{2,40}?)\s+(?:and|&|,|vs\.?)\s+([a-zA-Z0-9 .+#_-]{2,40})$/i);
  if (pairMatch && (linkDemand || /\bvs\.?\b/i.test(base))) {
    const first = pairMatch[1].trim();
    const second = pairMatch[2].trim();
    return [...new Set([first, second].filter(Boolean))].slice(0, 2);
  }

  const queries = [base];
  if (linkDemand && !/\bofficial\b/i.test(base) && base.length < 120) {
    const entityFocus = base
      .replace(/\b(?:official )?(?:links?|urls?|websites?|pages?|sites?) (?:of|for|to)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (entityFocus && entityFocus.toLowerCase() !== base.toLowerCase()) {
      queries[0] = entityFocus;
    }
  }

  return [...new Set(queries)].slice(0, 2);
}

function normalizeSearchResult(raw = {}) {
  const rawUrl = String(raw.url || "").trim();
  if (!/^https?:\/\//i.test(rawUrl)) return null;

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const domain = parsed.hostname.replace(/^www\./i, "");
  if (!domain) return null;

  const title = stripHtml(raw.title || domain).slice(0, 140) || domain;
  const snippet = stripHtml(raw.snippet || "").slice(0, 420);
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  return {
    title,
    url: parsed.toString(),
    domain,
    favicon,
    snippet,
    source: String(raw.source || "Web").slice(0, 40)
  };
}

async function searchTavily(query) {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return [];
  try {
    const res = await safeSearchFetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: 6,
        search_depth: "basic",
        include_answer: false
      })
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).slice(0, 6).map((r) => ({
      title: r.title || "Web Result",
      url: r.url || "",
      snippet: r.content || "",
      source: "Tavily"
    }));
  } catch {
    return [];
  }
}

async function searchSerper(query) {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) return [];
  try {
    const res = await safeSearchFetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey
      },
      body: JSON.stringify({ q: query, num: 6 })
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = [];
    if (data.knowledgeGraph?.website) {
      list.push({
        title: `${data.knowledgeGraph.title || query} — Official Website`,
        url: data.knowledgeGraph.website,
        snippet: data.knowledgeGraph.description || "",
        source: "Google Knowledge Graph"
      });
    }
    for (const r of (data.organic || []).slice(0, 6)) {
      list.push({
        title: r.title || "Web Result",
        url: r.link || "",
        snippet: r.snippet || "",
        source: "Google Serper"
      });
    }
    return list;
  } catch {
    return [];
  }
}

async function searchDuckDuckGo(query) {
  const results = [];
  // 1. DuckDuckGo Instant Answer JSON API (Zero-Key) - includes Official Websites in Results!
  try {
    const iaRes = await safeSearchFetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
    );
    if (iaRes.ok) {
      const data = await iaRes.json();
      if (Array.isArray(data.Results)) {
        for (const r of data.Results.slice(0, 2)) {
          if (r && r.FirstURL) {
            results.push({
              title: r.Text || `${data.Heading || query} — Official Site`,
              url: r.FirstURL,
              snippet: data.AbstractText || r.Text || "",
              source: "DuckDuckGo Official"
            });
          }
        }
      }
      if (data.AbstractText && data.AbstractURL) {
        results.push({
          title: data.Heading || query,
          url: data.AbstractURL,
          snippet: data.AbstractText,
          source: data.AbstractSource || "DuckDuckGo"
        });
      }
      if (Array.isArray(data.RelatedTopics)) {
        for (const item of data.RelatedTopics) {
          if (results.length >= 4) break;
          if (item && item.Text && item.FirstURL) {
            results.push({
              title: String(item.Text).split(" - ")[0],
              url: item.FirstURL,
              snippet: item.Text,
              source: "DuckDuckGo"
            });
          }
        }
      }
    }
  } catch {
    // Continue to HTML lite fallback
  }

  // 2. DuckDuckGo HTML Lite fallback for fresh web links
  if (results.length < 4) {
    try {
      const htmlRes = await safeSearchFetch(
        `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
        {
          headers: { Accept: "text/html" }
        }
      );
      if (htmlRes.ok) {
        const html = await htmlRes.text();
        const linkRegex = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        const snippetRegex = /<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
        const links = [...html.matchAll(linkRegex)];
        const snippets = [...html.matchAll(snippetRegex)];

        for (let i = 0; i < links.length && results.length < 6; i++) {
          let href = links[i][1] || "";
          if (href.includes("uddg=")) {
            try {
              const u = new URL(href.startsWith("//") ? `https:${href}` : href);
              href = u.searchParams.get("uddg") || href;
            } catch {}
          }
          if (!/^https?:\/\//i.test(href)) continue;
          const title = stripHtml(links[i][2]);
          const snippet = snippets[i] ? stripHtml(snippets[i][1]) : "";
          if (title && !results.some((r) => r.url === href)) {
            results.push({
              title,
              url: href,
              snippet,
              source: "DuckDuckGo Web"
            });
          }
        }
      }
    } catch {
      // Ignore DDG HTML failure
    }
  }

  return results;
}

async function searchWikipedia(query) {
  try {
    const res = await safeSearchFetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&utf8=&format=json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    const hits = data?.query?.search || [];
    return hits.map((h) => ({
      title: stripHtml(h.title),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(h.title || "").replace(/ /g, "_"))}`,
      snippet: stripHtml(h.snippet),
      source: "Wikipedia"
    }));
  } catch {
    return [];
  }
}

async function runSingleQuery(query) {
  const tavily = await searchTavily(query);
  if (tavily.length > 0) return { raw: tavily, engineUsed: "Tavily" };

  const serper = await searchSerper(query);
  if (serper.length > 0) return { raw: serper, engineUsed: "Google Serper" };

  const [ddg, wiki] = await Promise.all([
    searchDuckDuckGo(query),
    searchWikipedia(query)
  ]);

  return {
    raw: [...ddg, ...wiki],
    engineUsed: ddg.length > 0 ? "DuckDuckGo + Wikipedia" : wiki.length > 0 ? "Wikipedia" : "Web"
  };
}

/**
 * Rich ChatGPT/Gemini-grade web search returning normalized citations + query metadata.
 */
async function performSmartWebSearch(rawQuery = "") {
  const queries = buildSearchQueries(rawQuery);
  const linkDemand = hasLinkDemand(rawQuery);
  if (queries.length === 0) {
    return { sources: [], queries: [], engineUsed: "none", linkDemand };
  }

  const primary = await runSingleQuery(queries[0]);
  const rawPool = [...primary.raw];
  let engineUsed = primary.engineUsed;

  // Run secondary query in parallel/interleaved when multiple queries exist (e.g. "Python and TypeScript")
  if (queries[1]) {
    const secondary = await runSingleQuery(queries[1]);
    // Interleave results so both entities appear in the top 6 sources!
    const combined = [];
    const maxLen = Math.max(rawPool.length, secondary.raw.length);
    for (let i = 0; i < maxLen; i++) {
      if (rawPool[i]) combined.push(rawPool[i]);
      if (secondary.raw[i]) combined.push(secondary.raw[i]);
    }
    rawPool.length = 0;
    rawPool.push(...combined);
    if (engineUsed === "none" && secondary.engineUsed) {
      engineUsed = secondary.engineUsed;
    }
  }

  const seenUrls = new Set();
  const domainCounts = new Map();
  const normalized = [];

  for (const item of rawPool) {
    const norm = normalizeSearchResult(item);
    if (!norm) continue;
    const canonicalUrl = norm.url.replace(/\/+$/, "");
    if (seenUrls.has(canonicalUrl)) continue;

    // Maintain domain diversity unless pool is small
    const dCount = domainCounts.get(norm.domain) || 0;
    if (dCount >= 2 && normalized.length >= 3) continue;

    seenUrls.add(canonicalUrl);
    domainCounts.set(norm.domain, dCount + 1);
    normalized.push({
      ...norm,
      index: normalized.length + 1
    });

    if (normalized.length >= 6) break;
  }

  return {
    sources: normalized,
    queries,
    engineUsed,
    linkDemand
  };
}

/**
 * Backward-compatible array wrapper used by existing callers and tests.
 * @param {string} rawQuery
 */
async function performWebSearch(rawQuery = "") {
  const result = await performSmartWebSearch(rawQuery);
  return result.sources;
}

module.exports = {
  performWebSearch,
  performSmartWebSearch,
  detectWebSearchIntent,
  hasLinkDemand,
  buildSearchQueries
};
