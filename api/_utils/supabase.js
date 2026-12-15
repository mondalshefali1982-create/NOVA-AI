const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");

const SUPABASE_URL = process.env.SUPABASE_URL || "https://zoatfgioaygwpoebuubt.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "";

let supabaseClient = null;

function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;

  try {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    return supabaseClient;
  } catch (err) {
    console.warn("[supabase] Client initialization error:", err.message);
    return null;
  }
}

function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_KEY && getSupabaseClient());
}

async function verifyUserToken(token) {
  const sb = getSupabaseClient();
  if (!sb || !token) return null;
  try {
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user;
  } catch (err) {
    console.warn("[supabase] Token verification exception:", err.message);
    return null;
  }
}

// ── USERS ─────────────────────────────────────────────────────────────
async function findUserByEmail(email = "") {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const clean = String(email).trim().toLowerCase();
  const { data, error } = await sb
    .from("users")
    .select("*")
    .eq("email", clean)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("[supabase] findUserByEmail error:", error.message);
    return null;
  }
  return data;
}

async function findUserById(id = "") {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb
    .from("users")
    .select("id, name, email, created_at")
    .eq("id", String(id))
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("[supabase] findUserById error:", error.message);
    return null;
  }
  return data;
}

async function createUser({ id, name, email, password }) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase is not configured.");
  const finalId = id ? String(id) : `usr_${Date.now()}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const cleanEmail = String(email).trim().toLowerCase();

  const { data, error } = await sb
    .from("users")
    .insert([
      {
        id: finalId,
        name: String(name).trim(),
        email: cleanEmail,
        password,
        created_at: new Date().toISOString()
      }
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ── CONVERSATIONS ─────────────────────────────────────────────────────
async function listConversations(userId) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("conversations")
    .select("*")
    .eq("user_id", String(userId))
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[supabase] listConversations error:", error.message);
    return [];
  }

  return (data || []).map((c) => ({
    id: c.id,
    title: c.title,
    createdAt: new Date(c.created_at).getTime(),
    updatedAt: new Date(c.updated_at).getTime(),
    messages: (c.messages || [])
      .map((m) => ({
        type: m.role || m.type,
        text: m.content || m.text || "",
        createdAt: m.timestamp ? new Date(m.timestamp).getTime() : Date.now()
      }))
      .filter((m) => m.type && typeof m.text === "string")
  }));
}

async function upsertConversation(userId, conversation) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();

  const messages = Array.isArray(conversation.messages)
    ? conversation.messages
        .filter((m) => m && typeof (m.text || m.content) === "string")
        .map((m) => ({
          role: (m.role || m.type) === "user" ? "user" : "ai",
          content: m.content || m.text || "",
          timestamp: m.timestamp ? new Date(m.timestamp).toISOString() : now
        }))
    : [];

  const row = {
    id: String(conversation.id),
    user_id: String(userId),
    title: String(conversation.title || "New chat"),
    messages,
    created_at: conversation.createdAt ? new Date(conversation.createdAt).toISOString() : now,
    updated_at: now
  };

  const { data, error } = await sb
    .from("conversations")
    .upsert([row], { onConflict: "user_id,id" })
    .select("id")
    .single();

  if (error) {
    console.warn("[supabase] upsertConversation error:", error.message);
    return null;
  }
  return data;
}

async function deleteConversation(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb
    .from("conversations")
    .delete()
    .eq("user_id", String(userId))
    .eq("id", String(id));

  if (error) {
    console.warn("[supabase] deleteConversation error:", error.message);
    return false;
  }
  return true;
}

// ── WEBSITES ──────────────────────────────────────────────────────────
async function listWebsites(userId, limit = 50) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("websites")
    .select("*")
    .eq("user_id", String(userId))
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[supabase] listWebsites error:", error.message);
    return [];
  }

  return (data || []).map((w) => {
    const multiFiles = w.files && typeof w.files === "object"
      ? { ...w.files, "index.html": w.files["index.html"] || w.html || "" }
      : { "index.html": w.html || "" };

    return {
      id: w.id,
      name: w.name,
      prompt: w.prompt,
      websiteType: w.website_type,
      thumbnail: w.thumbnail,
      html: w.html || multiFiles["index.html"] || "",
      modelUsed: w.model_used,
      generationTimeMs: w.generation_time_ms || 0,
      logs: w.logs || {},
      meta: w.meta || {},
      files: multiFiles,
      createdAt: new Date(w.created_at).getTime(),
      updatedAt: new Date(w.updated_at).getTime()
    };
  });
}

async function upsertWebsite(userId, website) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();

  const multiFiles = website.files && typeof website.files === "object"
    ? { ...website.files, "index.html": website.files["index.html"] || website.html || "" }
    : { "index.html": website.html || "" };

  const row = {
    id: String(website.id),
    user_id: String(userId),
    name: String(website.name || website.meta?.name || "Generated Website"),
    prompt: String(website.prompt || "").slice(0, 4000),
    website_type: String(website.websiteType || website.meta?.websiteType || "Custom Website"),
    thumbnail: String(website.thumbnail || ""),
    html: String(website.html || multiFiles["index.html"] || ""),
    model_used: String(website.modelUsed || website.meta?.modelUsed || ""),
    generation_time_ms: Number(website.generationTimeMs || website.meta?.generationTimeMs || 0),
    logs: website.logs || {},
    meta: website.meta || {},
    files: multiFiles,
    created_at: website.createdAt ? new Date(website.createdAt).toISOString() : now,
    updated_at: now
  };

  const { data, error } = await sb
    .from("websites")
    .upsert([row], { onConflict: "user_id,id" })
    .select("id")
    .single();

  if (error) {
    console.warn("[supabase] upsertWebsite error:", error.message);
    return null;
  }
  return data;
}

async function deleteWebsite(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb
    .from("websites")
    .delete()
    .eq("user_id", String(userId))
    .eq("id", String(id));

  if (error) {
    console.warn("[supabase] deleteWebsite error:", error.message);
    return false;
  }
  return true;
}

// ── VIDEOS ────────────────────────────────────────────────────────────
async function listVideos(userId, limit = 50) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("videos")
    .select("*")
    .eq("user_id", String(userId))
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[supabase] listVideos error:", error.message);
    return [];
  }

  return (data || []).map((v) => ({
    id: v.id,
    prompt: v.prompt,
    model: v.model,
    videoUrl: v.video_url,
    aspectRatio: v.aspect_ratio,
    duration: v.duration,
    quality: v.quality,
    createdAt: new Date(v.created_at).getTime(),
    updatedAt: new Date(v.updated_at).getTime()
  }));
}

async function upsertVideo(userId, video) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();

  const row = {
    id: String(video.id),
    user_id: String(userId),
    prompt: String(video.prompt || ""),
    model: String(video.model || "Wan-AI/Wan2.1-T2V-14B"),
    video_url: String(video.videoUrl || ""),
    thumbnail: String(video.thumbnail || ""),
    duration: String(video.duration || "5 seconds"),
    aspect_ratio: String(video.aspectRatio || "16:9"),
    quality: String(video.quality || "Fast"),
    created_at: video.createdAt ? new Date(video.createdAt).toISOString() : now,
    updated_at: now
  };

  const { data, error } = await sb
    .from("videos")
    .upsert([row], { onConflict: "user_id,id" })
    .select("id")
    .single();

  if (error) {
    console.warn("[supabase] upsertVideo error:", error.message);
    return null;
  }
  return data;
}

async function deleteVideo(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb
    .from("videos")
    .delete()
    .eq("user_id", String(userId))
    .eq("id", String(id));

  if (error) {
    console.warn("[supabase] deleteVideo error:", error.message);
    return false;
  }
  return true;
}

// ── MEMORIES (AI LONG-TERM MEMORY) ────────────────────────────────────
async function listMemories(userId, limit = 20) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("memories")
    .select("*")
    .eq("user_id", String(userId))
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[supabase] listMemories error:", error.message);
    return [];
  }
  return data || [];
}

async function createMemory({ userId, content, category = "general", importance = "medium" }) {
  const sb = getSupabaseClient();
  if (!sb) return null;

  // Avoid exact duplicates
  const { data: existing } = await sb
    .from("memories")
    .select("id")
    .eq("user_id", String(userId))
    .eq("content", String(content))
    .limit(1);

  if (existing && existing.length > 0) return existing[0];

  const { data, error } = await sb
    .from("memories")
    .insert([
      {
        user_id: String(userId),
        content: String(content),
        category: String(category),
        importance: String(importance),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ])
    .select()
    .single();

  if (error) {
    console.warn("[supabase] createMemory error:", error.message);
    return null;
  }
  return data;
}

// ── PERSONAS (CUSTOM AI GEMS) ─────────────────────────────────────────
async function listPersonas(userId) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("personas")
    .select("*")
    .eq("user_id", String(userId))
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[supabase] listPersonas warning:", error.message);
    return [];
  }
  return (data || []).map((p) => ({
    id: p.id,
    name: p.name,
    icon: p.icon || "✨",
    systemPrompt: p.system_prompt || "",
    createdAt: p.created_at,
    updatedAt: p.updated_at
  }));
}

async function upsertPersona(userId, persona) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();
  const row = {
    id: String(persona.id || `gem_${crypto.randomUUID().slice(0, 12)}`),
    user_id: String(userId),
    name: String(persona.name || "Custom Gem").slice(0, 80),
    icon: String(persona.icon || "✨").slice(0, 8),
    system_prompt: String(persona.systemPrompt || "").slice(0, 600),
    created_at: persona.createdAt || now,
    updated_at: now
  };
  const { data, error } = await sb.from("personas").upsert([row], { onConflict: "id" }).select().single();
  if (error) {
    console.warn("[supabase] upsertPersona warning:", error.message);
    return null;
  }
  return data;
}

async function deletePersona(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb.from("personas").delete().eq("user_id", String(userId)).eq("id", String(id));
  if (error) {
    console.warn("[supabase] deletePersona warning:", error.message);
    return false;
  }
  return true;
}

// ── SMART NOTES ───────────────────────────────────────────────────────
async function listNotes(userId) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("notes")
    .select("*")
    .eq("user_id", String(userId))
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[supabase] listNotes warning:", error.message);
    return [];
  }
  return (data || []).map((n) => ({
    id: n.id,
    title: n.title,
    content: n.content || "",
    tags: Array.isArray(n.tags) ? n.tags : [],
    createdAt: n.created_at,
    updatedAt: n.updated_at
  }));
}

async function upsertNote(userId, note) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();
  const row = {
    id: String(note.id || `note_${crypto.randomUUID().slice(0, 12)}`),
    user_id: String(userId),
    title: String(note.title || "Untitled Note").slice(0, 160),
    content: String(note.content || "").slice(0, 50000),
    tags: Array.isArray(note.tags) ? note.tags.slice(0, 8) : [],
    created_at: note.createdAt || now,
    updated_at: now
  };
  const { data, error } = await sb.from("notes").upsert([row], { onConflict: "id" }).select().single();
  if (error) {
    console.warn("[supabase] upsertNote warning:", error.message);
    return null;
  }
  return data;
}

async function deleteNote(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb.from("notes").delete().eq("user_id", String(userId)).eq("id", String(id));
  if (error) {
    console.warn("[supabase] deleteNote warning:", error.message);
    return false;
  }
  return true;
}

// ── KNOWLEDGE VAULT (RAG LITE) ────────────────────────────────────────
async function listKnowledgeDocs(userId) {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from("knowledge_docs")
    .select("*")
    .eq("user_id", String(userId))
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[supabase] listKnowledgeDocs warning:", error.message);
    return [];
  }
  return (data || []).map((d) => ({
    id: d.id,
    title: d.title,
    content: d.content || "",
    chunks: Array.isArray(d.chunks) ? d.chunks : [],
    createdAt: d.created_at,
    updatedAt: d.updated_at
  }));
}

async function upsertKnowledgeDoc(userId, doc) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const now = new Date().toISOString();
  const row = {
    id: String(doc.id || `doc_${crypto.randomUUID().slice(0, 12)}`),
    user_id: String(userId),
    title: String(doc.title || "Workspace Document").slice(0, 160),
    content: String(doc.content || "").slice(0, 50000),
    chunks: Array.isArray(doc.chunks) ? doc.chunks.slice(0, 60) : [],
    created_at: doc.createdAt || now,
    updated_at: now
  };
  const { data, error } = await sb.from("knowledge_docs").upsert([row], { onConflict: "id" }).select().single();
  if (error) {
    console.warn("[supabase] upsertKnowledgeDoc warning:", error.message);
    return null;
  }
  return data;
}

async function deleteKnowledgeDoc(userId, id) {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const { error } = await sb.from("knowledge_docs").delete().eq("user_id", String(userId)).eq("id", String(id));
  if (error) {
    console.warn("[supabase] deleteKnowledgeDoc warning:", error.message);
    return false;
  }
  return true;
}

// ── SHAREABLE LINKS ───────────────────────────────────────────────────
async function createSharedLink(userId, { resourceType, title, payload }) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const sid = `shr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const row = {
    id: sid,
    user_id: String(userId),
    resource_type: resourceType === "website" ? "website" : "chat",
    title: String(title || "Shared NOVA Asset").slice(0, 160),
    payload,
    created_at: new Date().toISOString()
  };
  const { data, error } = await sb.from("shared_links").insert([row]).select("id, resource_type, title, created_at").single();
  if (error) {
    console.warn("[supabase] createSharedLink warning:", error.message);
    return null;
  }
  return {
    id: data.id,
    resourceType: data.resource_type,
    title: data.title,
    createdAt: data.created_at
  };
}

async function getSharedLink(id) {
  const sb = getSupabaseClient();
  if (!sb || !id) return null;
  const { data, error } = await sb
    .from("shared_links")
    .select("id, resource_type, title, payload, created_at")
    .eq("id", String(id))
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return {
    id: data.id,
    resourceType: data.resource_type,
    title: data.title,
    payload: data.payload,
    createdAt: data.created_at
  };
}

// ── USER SETTINGS & BYOK ──────────────────────────────────────────────
async function getUserSettings(userId) {
  const sb = getSupabaseClient();
  if (!sb || !userId) return null;
  const { data, error } = await sb
    .from("user_settings")
    .select("*")
    .eq("user_id", String(userId))
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return {
    userId: data.user_id,
    encryptedGeminiKey: data.encrypted_gemini_key || "",
    geminiMask: data.gemini_mask || "",
    encryptedOpenRouterKey: data.encrypted_openrouter_key || "",
    openrouterMask: data.openrouter_mask || "",
    theme: data.theme || "aurora"
  };
}

async function saveUserSettings(userId, patch) {
  const sb = getSupabaseClient();
  if (!sb || !userId) return null;
  const existing = (await getUserSettings(userId)) || {};
  const row = {
    user_id: String(userId),
    encrypted_gemini_key: patch.encryptedGeminiKey !== undefined ? patch.encryptedGeminiKey : (existing.encryptedGeminiKey || ""),
    gemini_mask: patch.geminiMask !== undefined ? patch.geminiMask : (existing.geminiMask || ""),
    encrypted_openrouter_key: patch.encryptedOpenRouterKey !== undefined ? patch.encryptedOpenRouterKey : (existing.encryptedOpenRouterKey || ""),
    openrouter_mask: patch.openrouterMask !== undefined ? patch.openrouterMask : (existing.openrouterMask || ""),
    theme: patch.theme !== undefined ? patch.theme : (existing.theme || "aurora"),
    updated_at: new Date().toISOString()
  };
  const { data, error } = await sb.from("user_settings").upsert([row], { onConflict: "user_id" }).select().single();
  if (error) {
    console.warn("[supabase] saveUserSettings warning:", error.message);
    return null;
  }
  return data;
}

module.exports = {
  getSupabaseClient,
  isSupabaseConfigured,
  verifyUserToken,
  findUserByEmail,
  findUserById,
  createUser,
  listConversations,
  upsertConversation,
  deleteConversation,
  listWebsites,
  upsertWebsite,
  deleteWebsite,
  listVideos,
  upsertVideo,
  deleteVideo,
  listMemories,
  createMemory,
  listPersonas,
  upsertPersona,
  deletePersona,
  listNotes,
  upsertNote,
  deleteNote,
  listKnowledgeDocs,
  upsertKnowledgeDoc,
  deleteKnowledgeDoc,
  createSharedLink,
  getSharedLink,
  getUserSettings,
  saveUserSettings
};
