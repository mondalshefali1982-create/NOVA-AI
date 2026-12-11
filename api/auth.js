const connectDB = require("./_utils/db");
const { isDbConnected } = connectDB;
const User = require("./_models/User");
const localStore = require("./_utils/localStore");
const supabase = require("./_utils/supabase");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { verifyToken, getJwtSecret } = require("./_utils/auth");
const { encryptSecret, maskApiKey } = require("./_utils/crypto");
const { checkRateLimit, isHoneypotTriggered } = require("./_utils/rateLimiter");
const { setCors, handleOptions, getBody, sendError } = require("./_lib/gemini");

module.exports = async function handler(req, res) {
  setCors(res, req);
  if (handleOptions(req, res)) return;

  try {
    await connectDB();
    const dbActive = isDbConnected();

    // Support POST with action or fallback GET to action "me"
    const body = req.method === "POST" ? getBody(req) : {};
    const action = body.action || (req.method === "GET" ? "me" : "");

    if (!action) {
      return res.status(400).json({ error: "Action is required.", status: 400 });
    }

    // Bot honeypot spam protection
    if (isHoneypotTriggered(body)) {
      return res.status(400).json({ error: "Invalid submission.", status: 400 });
    }

    // Auth route rate limiting (25 attempts per minute)
    if (action === "login" || action === "signup" || action === "oauth_sync") {
      if (!checkRateLimit(req, "auth", 25, 60000)) {
        res.setHeader("Retry-After", "60");
        return res.status(429).json({ error: "Too many authentication requests. Please try again in 1 minute.", status: 429 });
      }
    }

    if (action === "login") {
      const { email, password } = body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required.", status: 400 });
      }

      let user = null;
      if (supabase.isSupabaseConfigured()) {
        user = await supabase.findUserByEmail(email);
      } else if (dbActive) {
        user = await User.findOne({ email: email.trim().toLowerCase() });
      } else {
        user = await localStore.findUser({ email });
      }

      if (!user) {
        return res.status(401).json({ error: "Invalid credentials.", status: 401 });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Invalid credentials.", status: 401 });
      }

      const userId = user._id ? user._id.toString() : user.id;
      const JWT_SECRET = getJwtSecret();
      const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
      return res.status(200).json({ token, user: { name: user.name, email: user.email } });
    }

    if (action === "signup") {
      const { name, email, password } = body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: "All fields are required.", status: 400 });
      }

      const cleanEmail = email.trim().toLowerCase();
      const JWT_SECRET = getJwtSecret();

      if (supabase.isSupabaseConfigured()) {
        const existingUser = await supabase.findUserByEmail(cleanEmail);
        if (existingUser) {
          return res.status(400).json({ error: "Email already in use.", status: 400 });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await supabase.createUser({ name: name.trim(), email: cleanEmail, password: hashedPassword });
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
        return res.status(201).json({ token, user: { name: user.name, email: user.email } });
      } else if (dbActive) {
        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingUser) {
          return res.status(400).json({ error: "Email already in use.", status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name: name.trim(), email: cleanEmail, password: hashedPassword });
        const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" });
        return res.status(201).json({ token, user: { name: user.name, email: user.email } });
      } else {
        const existingUser = await localStore.findUser({ email: cleanEmail });
        if (existingUser) {
          return res.status(400).json({ error: "Email already in use.", status: 400 });
        }

        const user = await localStore.createUser({ name, email: cleanEmail, password });
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
        return res.status(201).json({ token, user: { name: user.name, email: user.email } });
      }
    }

    if (action === "oauth_sync") {
      const oauthToken = req.headers.authorization?.replace(/^Bearer\s+/i, "") || body.oauthToken;
      if (!oauthToken) {
        return res.status(401).json({ error: "Cryptographic OAuth verification token is required.", status: 401 });
      }

      let verifiedUser = null;
      if (supabase.isSupabaseConfigured()) {
        verifiedUser = await supabase.verifyUserToken(oauthToken);
      }

      if (!verifiedUser || !verifiedUser.email) {
        return res.status(401).json({ error: "OAuth token verification failed. Unauthorized.", status: 401 });
      }

      const cleanEmail = verifiedUser.email.trim().toLowerCase();
      const userName = (
        verifiedUser.user_metadata?.full_name ||
        verifiedUser.user_metadata?.name ||
        cleanEmail.split("@")[0] ||
        "Google User"
      ).trim();
      const avatar = verifiedUser.user_metadata?.avatar_url || verifiedUser.user_metadata?.picture || "";

      let user = null;
      if (supabase.isSupabaseConfigured()) {
        user = await supabase.findUserByEmail(cleanEmail);
        if (!user) {
          const generatedPassword = await bcrypt.hash(`oauth_google_${crypto.randomUUID()}`, 10);
          user = await supabase.createUser({
            id: verifiedUser.id,
            name: userName,
            email: cleanEmail,
            password: generatedPassword
          });
        }
      } else if (dbActive) {
        user = await User.findOne({ email: cleanEmail });
        if (!user) {
          const generatedPassword = await bcrypt.hash(`oauth_google_${crypto.randomUUID()}`, 10);
          user = await User.create({
            name: userName,
            email: cleanEmail,
            password: generatedPassword
          });
        }
      } else {
        user = await localStore.findUser({ email: cleanEmail });
        if (!user) {
          user = await localStore.createUser({
            name: userName,
            email: cleanEmail,
            password: `oauth_google_${crypto.randomUUID()}`
          });
        }
      }

      const finalUserId = user.id || (user._id ? user._id.toString() : verifiedUser.id);
      const JWT_SECRET = getJwtSecret();
      const token = jwt.sign({ userId: finalUserId }, JWT_SECRET, { expiresIn: "7d" });
      return res.status(200).json({
        ok: true,
        token,
        user: {
          id: finalUserId,
          name: user.name || userName,
          email: user.email || cleanEmail,
          avatar
        }
      });
    }

    if (action === "logout") {
      return res.status(200).json({ message: "Logged out successfully." });
    }

    if (action === "me") {
      try {
        const decoded = verifyToken(req);
        let user = null;
        if (supabase.isSupabaseConfigured()) {
          user = await supabase.findUserById(decoded.userId);
        } else if (dbActive) {
          user = await User.findById(decoded.userId).select("-password");
        } else {
          user = await localStore.findUserById(decoded.userId);
        }

        if (!user) {
          return res.status(401).json({ error: "User session not found or expired.", status: 401 });
        }
        return res.status(200).json({ user: { name: user.name, email: user.email } });
      } catch (error) {
        return res.status(401).json({ error: "Unauthorized or expired token.", status: 401 });
      }
    }

    if (action === "get_byok_status") {
      try {
        const decoded = verifyToken(req);
        const uid = decoded.userId;
        let settings = null;
        if (supabase.isSupabaseConfigured()) {
          settings = await supabase.getUserSettings(uid);
        }
        if (!settings) {
          settings = localStore.getUserSettings(uid);
        }
        return res.status(200).json({
          hasGemini: Boolean(settings?.encryptedGeminiKey),
          geminiMask: settings?.geminiMask || "",
          hasOpenRouter: Boolean(settings?.encryptedOpenRouterKey),
          openrouterMask: settings?.openrouterMask || ""
        });
      } catch {
        return res.status(401).json({ error: "Unauthorized: Login required to view API key status.", status: 401 });
      }
    }

    if (action === "save_byok") {
      try {
        const decoded = verifyToken(req);
        const uid = decoded.userId;
        const geminiKey = typeof body.geminiKey === "string" ? body.geminiKey.trim() : undefined;
        const openrouterKey = typeof body.openrouterKey === "string" ? body.openrouterKey.trim() : undefined;

        const patch = {};
        if (geminiKey !== undefined) {
          patch.encryptedGeminiKey = geminiKey ? encryptSecret(geminiKey) : "";
          patch.geminiMask = geminiKey ? maskApiKey(geminiKey) : "";
        }
        if (openrouterKey !== undefined) {
          patch.encryptedOpenRouterKey = openrouterKey ? encryptSecret(openrouterKey) : "";
          patch.openrouterMask = openrouterKey ? maskApiKey(openrouterKey) : "";
        }

        let saved = null;
        if (supabase.isSupabaseConfigured()) {
          saved = await supabase.saveUserSettings(uid, patch);
        }
        if (!saved) {
          localStore.saveUserSettings(uid, patch);
        }

        const current = saved || localStore.getUserSettings(uid);
        return res.status(200).json({
          ok: true,
          hasGemini: Boolean(current?.encrypted_gemini_key || current?.encryptedGeminiKey),
          geminiMask: current?.gemini_mask || current?.geminiMask || "",
          hasOpenRouter: Boolean(current?.encrypted_openrouter_key || current?.encryptedOpenRouterKey),
          openrouterMask: current?.openrouter_mask || current?.openrouterMask || ""
        });
      } catch {
        return res.status(401).json({ error: "Unauthorized: Login required to configure API keys.", status: 401 });
      }
    }

    if (action === "clear_byok") {
      try {
        const decoded = verifyToken(req);
        const uid = decoded.userId;
        const patch = {
          encryptedGeminiKey: "",
          geminiMask: "",
          encryptedOpenRouterKey: "",
          openrouterMask: ""
        };
        if (supabase.isSupabaseConfigured()) {
          await supabase.saveUserSettings(uid, patch);
        }
        localStore.saveUserSettings(uid, patch);
        return res.status(200).json({ ok: true, hasGemini: false, geminiMask: "", hasOpenRouter: false, openrouterMask: "" });
      } catch {
        return res.status(401).json({ error: "Unauthorized.", status: 401 });
      }
    }

    return res.status(400).json({ error: `Unknown action: ${action}`, status: 400 });
  } catch (error) {
    sendError(res, error);
  }
};
