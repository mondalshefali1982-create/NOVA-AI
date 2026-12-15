// Lightweight In-Memory Sliding-Window Rate Limiter & Bot Protection
const ipWindows = new Map();
const MAX_TRACKED_IPS = 5000;

// Periodic cleanup of stale IP windows every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of ipWindows.entries()) {
    if (now - record.startTime > 120000) {
      ipWindows.delete(key);
    }
  }
}, 120000).unref();

function getClientIp(req) {
  // Use Vercel verified header if present
  if (req.headers["x-vercel-forwarded-for"]) {
    return String(req.headers["x-vercel-forwarded-for"]).split(",")[0].trim();
  }

  // Use trusted remote address or fallback
  const socketIp = req.socket?.remoteAddress;
  if (socketIp && socketIp !== "127.0.0.1" && socketIp !== "::1") {
    return socketIp;
  }

  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const parts = String(forwarded).split(",").map(p => p.trim()).filter(Boolean);
    // Take the rightmost IP appended by the trusted infrastructure
    return parts[parts.length - 1] || "127.0.0.1";
  }

  return req.headers["x-real-ip"] || socketIp || "127.0.0.1";
}

/**
 * Check if a request exceeds the allowed rate limit
 * @param {object} req - HTTP request
 * @param {string} scope - 'auth' | 'ai' | 'sync'
 * @param {number} maxRequests - allowed hits in window
 * @param {number} windowMs - window size in milliseconds
 * @returns {boolean} true if allowed, false if rate limited
 */
function checkRateLimit(req, scope = "general", maxRequests = 60, windowMs = 60000) {
  const ip = getClientIp(req);
  const key = `${scope}:${ip}`;
  const now = Date.now();

  // Guard against unbounded memory allocation
  if (ipWindows.size >= MAX_TRACKED_IPS) {
    const oldestKey = ipWindows.keys().next().value;
    if (oldestKey) ipWindows.delete(oldestKey);
  }

  const record = ipWindows.get(key) || { count: 0, startTime: now };

  if (now - record.startTime > windowMs) {
    record.count = 1;
    record.startTime = now;
    ipWindows.set(key, record);
    return true;
  }

  record.count += 1;
  ipWindows.set(key, record);

  return record.count <= maxRequests;
}

/**
 * Detect spam bot submissions via honeypot traps
 * @param {object} body - JSON request body
 * @returns {boolean} true if honeypot was triggered (bot detected)
 */
function isHoneypotTriggered(body = {}) {
  if (!body || typeof body !== "object") return false;
  // Common honeypot field names that humans don't fill out
  const honeypots = ["honeypot", "website_trap", "_gotcha", "company_hp"];
  for (const field of honeypots) {
    if (body[field] && String(body[field]).trim().length > 0) {
      return true;
    }
  }
  return false;
}

module.exports = {
  getClientIp,
  checkRateLimit,
  isHoneypotTriggered
};
