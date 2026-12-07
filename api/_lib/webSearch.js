/**
 * Zero-Key & Optional-Key Live Web Search Engine (SSRF-Safe)
 * Combines DuckDuckGo Instant Answer + HTML Lite + Wikipedia REST API.
 * Optionally uses TAVILY_API_KEY or SERPER_API_KEY if configured in env.
 */

const ALLOWED_SEARCH_HOSTS = new Set([
  "api.tavily.com",
  "google.serper.dev",
  "api.duckduckgo.com",
  "html.duckduckgo.com",
  "en.wikipedia.org"
]);

async function safeSearchFetch(url, options = {}, timeoutMs = 4500) {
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
        "User-Agent": "NOVA-AI-Search/1.0 (+https://nova-ai-rohann.vercel.app)",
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
        max_results: 5,
        search_depth: "basic"
      })
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).slice(0, 5).map((r) => ({
      title: String(r.title || "Web Result").slice(0, 140),
      url: String(r.url || ""),
      snippet: String(r.content || "").slice(0, 320),
      source: "Tavily Web Search"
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
      body: JSON.stringify({ q: query, num: 5 })
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.organic || []).slice(0, 5).map((r) => ({
      title: String(r.title || "Web Result").slice(0, 140),
      url: String(r.link || ""),
      snippet: String(r.snippet || "").slice(0, 320),
      source: "Google Serper"
    }));
  } catch {
    return [];
  }
}

async function searchDuckDuckGo(query) {
  const results = [];
  // 1. DuckDuckGo Instant Answer JSON API (Zero-Key)
  try {
    const iaRes = await safeSearchFetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`
    );
    if (iaRes.ok) {
      const data = await iaRes.json();
      if (data.AbstractText && data.AbstractURL) {
        results.push({
          title: data.Heading || query,
          url: data.AbstractURL,
          snippet: String(data.AbstractText).slice(0, 320),
          source: data.AbstractSource || "DuckDuckGo"
        });
      }
      if (Array.isArray(data.RelatedTopics)) {
        for (const item of data.RelatedTopics) {
          if (results.length >= 4) break;
          if (item && item.Text && item.FirstURL) {
            results.push({
              title: String(item.Text).split(" - ")[0].slice(0, 120),
              url: item.FirstURL,
              snippet: String(item.Text).slice(0, 280),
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
  if (results.length < 3) {
    try {
      const htmlRes = await safeSearchFetch(
        `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Accept: "text/html"
          }
        }
      );
      if (htmlRes.ok) {
        const html = await htmlRes.text();
        const linkRegex = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        const snippetRegex = /<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
        const links = [...html.matchAll(linkRegex)];
        const snippets = [...html.matchAll(snippetRegex)];

        for (let i = 0; i < links.length && results.length < 5; i++) {
          let href = links[i][1] || "";
          // Unwrap uddg redirect URL if present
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
              title: title.slice(0, 140),
              url: href,
              snippet: snippet.slice(0, 320),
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
      title: stripHtml(h.title).slice(0, 140),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(String(h.title || "").replace(/ /g, "_"))}`,
      snippet: stripHtml(h.snippet).slice(0, 320),
      source: "Wikipedia"
    }));
  } catch {
    return [];
  }
}

/**
 * Perform live web search using configured keys or zero-key public sources.
 * @param {string} rawQuery
 * @returns {Promise<Array<{title: string, url: string, snippet: string, source: string}>>}
 */
async function performWebSearch(rawQuery = "") {
  const query = String(rawQuery || "").trim().slice(0, 240);
  if (!query) return [];

  // Prefer dedicated search API if user added a key in Vercel
  const tavily = await searchTavily(query);
  if (tavily.length > 0) return tavily;

  const serper = await searchSerper(query);
  if (serper.length > 0) return serper;

  // Otherwise run zero-key parallel search (DuckDuckGo + Wikipedia)
  const [ddg, wiki] = await Promise.all([
    searchDuckDuckGo(query),
    searchWikipedia(query)
  ]);

  const combined = [...ddg];
  for (const w of wiki) {
    if (combined.length >= 5) break;
    if (!combined.some((r) => r.url === w.url)) {
      combined.push(w);
    }
  }

  return combined.slice(0, 5);
}

module.exports = {
  performWebSearch
};
