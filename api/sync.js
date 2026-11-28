const connectDB = require("./_utils/db");
const { isDbConnected } = connectDB;
const Conversation = require("./_models/Conversation");
const WebsiteProject = require("./_models/WebsiteProject");
const VideoProject = require("./_models/VideoProject");
const localStore = require("./_utils/localStore");
const supabase = require("./_utils/supabase");
const { verifyToken } = require("./_utils/auth");
const { checkRateLimit } = require("./_utils/rateLimiter");
const { setCors, handleOptions, getBody, sendError } = require("./_lib/gemini");

module.exports = async function handler(req, res) {
  setCors(res);
  if (handleOptions(req, res)) return;

  try {
    if (!checkRateLimit(req, "sync", 60, 60000)) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({ error: "Too many sync requests. Please try again shortly.", status: 429 });
    }

    await connectDB();
    const dbActive = isDbConnected();

    let userId = null;
    try {
      const decoded = verifyToken(req);
      userId = decoded.userId;
    } catch (err) {
      return res.status(401).json({ error: "Unauthorized: Valid authentication token required.", status: 401 });
    }

    if (req.method === "GET") {
      const action = req.query ? req.query.action : null;
      if (!action) {
        return res.status(400).json({ error: "Query parameter 'action' is required.", status: 400 });
      }

      if (action === "conversation") {
        if (supabase.isSupabaseConfigured() && userId !== "guest_user") {
          const conversations = await supabase.listConversations(userId);
          return res.status(200).json({ conversations });
        } else if (dbActive && userId !== "guest_user") {
          const conversations = await Conversation.find({ userId }).sort({ updatedAt: -1 });
          const formatted = conversations.map(c => ({
            id: c.id,
            title: c.title,
            createdAt: toClientTime(c.createdAt),
            updatedAt: toClientTime(c.updatedAt),
            messages: (c.messages || []).map(m => ({
              type: m.role || m.type,
              text: m.content || m.text || "",
              createdAt: toClientTime(m.timestamp || m.createdAt)
            })).filter(m => m.type && typeof m.text === "string")
          }));
          return res.status(200).json({ conversations: formatted });
        } else {
          const list = localStore.findConversations(userId);
          return res.status(200).json({ conversations: list });
        }
      }

      if (action === "website") {
        if (supabase.isSupabaseConfigured() && userId !== "guest_user") {
          const websites = await supabase.listWebsites(userId);
          return res.status(200).json({ websites });
        } else if (dbActive && userId !== "guest_user") {
          const websites = await WebsiteProject.find({ userId }).sort({ updatedAt: -1 }).limit(50);
          return res.status(200).json({ websites: websites.map(toClientWebsite) });
        } else {
          const list = localStore.findWebsites(userId);
          return res.status(200).json({ websites: list });
        }
      }

      if (action === "video") {
        if (supabase.isSupabaseConfigured() && userId !== "guest_user") {
          const videos = await supabase.listVideos(userId);
          return res.status(200).json({ videos });
        } else if (dbActive && userId !== "guest_user") {
          const videos = await VideoProject.find({ userId }).sort({ updatedAt: -1 }).limit(50);
          return res.status(200).json({ videos: videos.map(toClientVideo) });
        } else {
          const list = localStore.findVideos(userId);
          return res.status(200).json({ videos: list });
        }
      }

      return res.status(400).json({ error: `Unknown GET action: ${action}`, status: 400 });
    }

    if (req.method === "POST") {
      const body = getBody(req);
      const { action, subAction, id } = body;

      if (!action) {
        return res.status(400).json({ error: "Action is required in request body.", status: 400 });
      }

      if (id !== undefined && (typeof id !== "string" || !id.trim() || id.includes("$") || id.includes("."))) {
        return res.status(400).json({ error: "Invalid identifier supplied.", status: 400 });
      }

      if (action === "conversation") {
        if (subAction === "delete" && id) {
          if (supabase.isSupabaseConfigured()) {
            await supabase.deleteConversation(userId, id);
          } else if (dbActive) {
            await Conversation.findOneAndDelete({ id: String(id), userId });
          } else {
            localStore.deleteConversation(userId, id);
          }
          return res.status(200).json({ status: "deleted", id });
        }
        if (subAction === "upsert" && body.conversation) {
          const normalized = normalizeConversationForDatabase(body.conversation, userId);
          if (supabase.isSupabaseConfigured()) {
            const saved = await supabase.upsertConversation(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved ? saved.id : normalized.id });
          } else if (dbActive) {
            const updated = await Conversation.findOneAndUpdate(
              { id: normalized.id, userId },
              normalized,
              { new: true, upsert: true, runValidators: true }
            );
            return res.status(200).json({ status: "synced", id: updated.id });
          } else {
            const saved = localStore.upsertConversation(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved.id });
          }
        }
      }

      if (action === "website") {
        if (subAction === "delete" && id) {
          if (supabase.isSupabaseConfigured()) {
            await supabase.deleteWebsite(userId, id);
          } else if (dbActive) {
            await WebsiteProject.findOneAndDelete({ id: String(id), userId });
          } else {
            localStore.deleteWebsite(userId, id);
          }
          return res.status(200).json({ status: "deleted", id });
        }
        if (subAction === "upsert" && body.website) {
          const normalized = normalizeWebsiteForDatabase(body.website, userId);
          if (supabase.isSupabaseConfigured()) {
            const saved = await supabase.upsertWebsite(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved ? saved.id : normalized.id });
          } else if (dbActive) {
            const updated = await WebsiteProject.findOneAndUpdate(
              { id: normalized.id, userId },
              normalized,
              { new: true, upsert: true, runValidators: true }
            );
            return res.status(200).json({ status: "synced", id: updated.id });
          } else {
            const saved = localStore.upsertWebsite(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved.id });
          }
        }
      }

      if (action === "video") {
        if (subAction === "delete" && id) {
          if (supabase.isSupabaseConfigured()) {
            await supabase.deleteVideo(userId, id);
          } else if (dbActive) {
            await VideoProject.findOneAndDelete({ id: String(id), userId });
          } else {
            localStore.deleteVideo(userId, id);
          }
          return res.status(200).json({ status: "deleted", id });
        }
        if (subAction === "upsert" && body.video) {
          const normalized = normalizeVideoForDatabase(body.video, userId);
          if (supabase.isSupabaseConfigured()) {
            const saved = await supabase.upsertVideo(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved ? saved.id : normalized.id });
          } else if (dbActive) {
            const updated = await VideoProject.findOneAndUpdate(
              { id: normalized.id, userId },
              normalized,
              { new: true, upsert: true, runValidators: true }
            );
            return res.status(200).json({ status: "synced", id: updated.id });
          } else {
            const saved = localStore.upsertVideo(userId, normalized);
            return res.status(200).json({ status: "synced", id: saved.id });
          }
        }
      }

      return res.status(400).json({ error: "Invalid sync action payload.", status: 400 });
    }

    res.status(405).json({ error: "Method not allowed.", status: 405 });
  } catch (error) {
    if (error.message && (error.message.includes("token") || error.message.includes("Unauthorized"))) {
      return res.status(401).json({ error: error.message, status: 401 });
    }
    sendError(res, error);
  }
};

function normalizeConversationForDatabase(conversation, userId) {
  const now = new Date();
  return {
    id: conversation.id,
    userId,
    title: conversation.title || "New chat",
    createdAt: toDate(conversation.createdAt) || now,
    updatedAt: toDate(conversation.updatedAt) || now,
    messages: Array.isArray(conversation.messages)
      ? conversation.messages
          .filter(message => message && typeof (message.text || message.content) === "string")
          .map(message => {
            const role = message.role || message.type;
            return {
              role: role === "user" ? "user" : "ai",
              content: message.content || message.text,
              timestamp: toDate(message.timestamp || message.createdAt) || now
            };
          })
      : []
  };
}

function normalizeWebsiteForDatabase(website, userId) {
  const now = new Date();
  const multiFiles = website.files && typeof website.files === "object"
    ? { ...website.files, "index.html": website.files["index.html"] || website.html || "" }
    : { "index.html": website.html || "" };

  return {
    id: website.id,
    userId,
    name: website.name || website.meta?.name || "Generated Website",
    prompt: String(website.prompt || "").slice(0, 4000),
    websiteType: website.websiteType || website.meta?.websiteType || "Custom Website",
    thumbnail: website.thumbnail || "",
    html: website.html || multiFiles["index.html"] || "",
    modelUsed: website.modelUsed || website.meta?.modelUsed || "",
    generationTimeMs: Number(website.generationTimeMs || website.meta?.generationTimeMs || 0),
    logs: website.logs || {},
    meta: website.meta || {},
    files: multiFiles,
    createdAt: toDate(website.createdAt) || now,
    updatedAt: toDate(website.updatedAt) || now
  };
}

function toClientWebsite(website) {
  const multiFiles = website.files && typeof website.files === "object"
    ? { ...website.files, "index.html": website.files["index.html"] || website.html || "" }
    : { "index.html": website.html || "" };

  return {
    id: website.id,
    name: website.name,
    prompt: website.prompt,
    websiteType: website.websiteType,
    thumbnail: website.thumbnail,
    html: website.html || multiFiles["index.html"] || "",
    modelUsed: website.modelUsed,
    generationTimeMs: website.generationTimeMs || 0,
    logs: website.logs || {},
    meta: website.meta || {},
    files: multiFiles,
    createdAt: toClientTime(website.createdAt),
    updatedAt: toClientTime(website.updatedAt)
  };
}

function normalizeVideoForDatabase(video, userId) {
  const now = new Date();
  return {
    id: video.id,
    userId,
    prompt: video.prompt || "",
    model: video.model || "Wan-AI/Wan2.1-T2V-14B",
    videoUrl: video.videoUrl || "",
    aspectRatio: video.aspectRatio || "16:9",
    duration: video.duration || "5 seconds",
    quality: video.quality || "Fast",
    createdAt: toDate(video.createdAt) || now,
    updatedAt: toDate(video.updatedAt) || now
  };
}

function toClientVideo(video) {
  return {
    id: video.id,
    prompt: video.prompt,
    model: video.model,
    videoUrl: video.videoUrl,
    aspectRatio: video.aspectRatio,
    duration: video.duration,
    quality: video.quality,
    createdAt: toClientTime(video.createdAt),
    updatedAt: toClientTime(video.updatedAt)
  };
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toClientTime(value) {
  const date = toDate(value);
  return date ? date.getTime() : Date.now();
}
