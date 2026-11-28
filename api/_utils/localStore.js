const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const STORE_PATH = path.join(DATA_DIR, "local_db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error("[localStore] Could not create data directory:", err.message);
  }
}

// Initial default schema (zero pre-seeded credentials)
const DEFAULT_STORE = {
  users: [],
  conversations: [],
  websites: [],
  videos: [],
  memories: []
};

let cache = null;

function loadStore() {
  if (cache) return cache;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      cache = JSON.parse(raw);
    } else {
      cache = JSON.parse(JSON.stringify(DEFAULT_STORE));
      saveStore();
    }
  } catch (err) {
    console.warn("[localStore] Error reading store, using memory fallback:", err.message);
    cache = JSON.parse(JSON.stringify(DEFAULT_STORE));
  }
  return cache;
}

function saveStore() {
  if (!cache) return;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(cache, null, 2), "utf8");
  } catch (err) {
    console.warn("[localStore] Error saving store:", err.message);
  }
}

// ── Users ─────────────────────────────────────────────────────────────
async function findUser({ email }) {
  const store = loadStore();
  const lower = (email || "").toLowerCase();
  return store.users.find(u => u.email.toLowerCase() === lower) || null;
}

async function findUserById(id) {
  const store = loadStore();
  return store.users.find(u => u.id === id || u._id === id) || null;
}

async function createUser({ name, email, password }) {
  const store = loadStore();
  const hashedPassword = await bcrypt.hash(password, 10);
  const uid = "usr_" + Date.now() + "_" + crypto.randomUUID().replace(/-/g, "").slice(0, 12);

  const newUser = {
    id: uid,
    _id: uid,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password: hashedPassword,
    createdAt: new Date().toISOString()
  };

  store.users.push(newUser);
  saveStore();
  return newUser;
}

// ── Conversations ─────────────────────────────────────────────────────
function findConversations(userId) {
  if (!userId) return [];
  const store = loadStore();
  return (store.conversations || [])
    .filter(c => c.userId === userId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

function upsertConversation(userId, conversation) {
  if (!userId) throw new Error("userId is required for upsertConversation.");
  const store = loadStore();
  if (!store.conversations) store.conversations = [];

  const convId = String(conversation.id || "");
  const existingIdx = store.conversations.findIndex(c => c.id === convId && c.userId === userId);
  const now = new Date().toISOString();
  const item = {
    id: convId,
    userId: String(userId),
    title: String(conversation.title || "New chat").slice(0, 200),
    messages: Array.isArray(conversation.messages)
      ? conversation.messages.map(m => ({
          role: m.role === "user" ? "user" : "ai",
          content: String(m.content || m.text || "").slice(0, 50000),
          timestamp: m.timestamp || now
        }))
      : [],
    updatedAt: now,
    createdAt: conversation.createdAt || now
  };

  if (existingIdx !== -1) {
    store.conversations[existingIdx] = item;
  } else {
    store.conversations.unshift(item);
  }
  saveStore();
  return item;
}

function deleteConversation(userId, id) {
  if (!userId || !id) return false;
  const store = loadStore();
  if (!store.conversations) return false;
  const initialLen = store.conversations.length;
  store.conversations = store.conversations.filter(c => !(c.id === String(id) && c.userId === userId));
  if (store.conversations.length !== initialLen) {
    saveStore();
    return true;
  }
  return false;
}

// ── Websites ──────────────────────────────────────────────────────────
function findWebsites(userId) {
  if (!userId) return [];
  const store = loadStore();
  return (store.websites || [])
    .filter(w => w.userId === userId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

function upsertWebsite(userId, website) {
  if (!userId) throw new Error("userId is required for upsertWebsite.");
  const store = loadStore();
  if (!store.websites) store.websites = [];

  const webId = String(website.id || "");
  const existingIdx = store.websites.findIndex(w => w.id === webId && w.userId === userId);
  const now = new Date().toISOString();
  const item = {
    id: webId,
    userId: String(userId),
    name: String(website.name || "Custom Website").slice(0, 200),
    prompt: String(website.prompt || "").slice(0, 5000),
    websiteType: String(website.websiteType || "Custom Website").slice(0, 100),
    thumbnail: String(website.thumbnail || "").slice(0, 2000),
    html: String(website.html || "").slice(0, 200000),
    files: website.files && typeof website.files === "object" ? website.files : { "index.html": website.html || "" },
    updatedAt: now,
    createdAt: website.createdAt || now
  };

  if (existingIdx !== -1) {
    store.websites[existingIdx] = item;
  } else {
    store.websites.unshift(item);
  }
  saveStore();
  return item;
}

function deleteWebsite(userId, id) {
  if (!userId || !id) return false;
  const store = loadStore();
  if (!store.websites) return false;
  const initialLen = store.websites.length;
  store.websites = store.websites.filter(w => !(w.id === String(id) && w.userId === userId));
  if (store.websites.length !== initialLen) {
    saveStore();
    return true;
  }
  return false;
}

// ── Videos ────────────────────────────────────────────────────────────
function findVideos(userId) {
  if (!userId) return [];
  const store = loadStore();
  return (store.videos || [])
    .filter(v => v.userId === userId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

function upsertVideo(userId, video) {
  if (!userId) throw new Error("userId is required for upsertVideo.");
  const store = loadStore();
  if (!store.videos) store.videos = [];

  const vidId = String(video.id || "");
  const existingIdx = store.videos.findIndex(v => v.id === vidId && v.userId === userId);
  const now = new Date().toISOString();
  const item = {
    id: vidId,
    userId: String(userId),
    name: String(video.name || "AI Video Project").slice(0, 200),
    prompt: String(video.prompt || "").slice(0, 5000),
    model: String(video.model || "").slice(0, 100),
    videoUrl: String(video.videoUrl || "").slice(0, 2000),
    thumbnail: String(video.thumbnail || "").slice(0, 2000),
    duration: String(video.duration || "5 seconds").slice(0, 50),
    aspectRatio: String(video.aspectRatio || "16:9").slice(0, 20),
    quality: String(video.quality || "Fast").slice(0, 50),
    status: String(video.status || "completed").slice(0, 50),
    updatedAt: now,
    createdAt: video.createdAt || now
  };

  if (existingIdx !== -1) {
    store.videos[existingIdx] = item;
  } else {
    store.videos.unshift(item);
  }
  saveStore();
  return item;
}

function deleteVideo(userId, id) {
  if (!userId || !id) return false;
  const store = loadStore();
  if (!store.videos) return false;
  const initialLen = store.videos.length;
  store.videos = store.videos.filter(v => !(v.id === String(id) && v.userId === userId));
  if (store.videos.length !== initialLen) {
    saveStore();
    return true;
  }
  return false;
}

// ── Memories ──────────────────────────────────────────────────────────
function findMemories(userId) {
  if (!userId) return [];
  const store = loadStore();
  return (store.memories || []).filter(m => m.userId === userId);
}

function saveMemoryIfRelevant(message, userId) {
  if (!userId) return;
  const patterns = [
    { regex: /my name is ([a-zA-Z\s]{1,50})/i, category: "personal", importance: "high", formatter: (m) => `User name is ${m[1].trim()}` },
    { regex: /i am building ([a-zA-Z0-9\s_-]{1,80})/i, category: "project", importance: "high", formatter: (m) => `User is building ${m[1].trim()}` },
    { regex: /my goal is ([a-zA-Z0-9\s_-]{1,80})/i, category: "goal", importance: "high", formatter: (m) => `User goal is ${m[1].trim()}` },
    { regex: /i am a ([a-zA-Z\s]{1,50})/i, category: "career", importance: "medium", formatter: (m) => `User is a ${m[1].trim()}` },
    { regex: /i work as ([a-zA-Z\s]{1,50})/i, category: "career", importance: "medium", formatter: (m) => `User works as ${m[1].trim()}` }
  ];

  const store = loadStore();
  if (!store.memories) store.memories = [];

  for (const pattern of patterns) {
    const match = String(message || "").match(pattern.regex);
    if (!match) continue;

    const content = pattern.formatter(match).slice(0, 150);
    const existing = store.memories.find(m => m.content === content && m.userId === userId);
    if (!existing) {
      store.memories.push({
        userId: String(userId),
        content,
        category: pattern.category,
        importance: pattern.importance,
        createdAt: new Date().toISOString()
      });
      saveStore();
      console.log("[localStore] Memory saved:", content);
    }
    break;
  }
}

module.exports = {
  findUser,
  findUserById,
  createUser,
  findConversations,
  upsertConversation,
  deleteConversation,
  findWebsites,
  upsertWebsite,
  deleteWebsite,
  findVideos,
  upsertVideo,
  deleteVideo,
  findMemories,
  saveMemoryIfRelevant
};
