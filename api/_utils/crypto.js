const crypto = require("crypto");

/**
 * Resolve a 32-byte AES-256-GCM encryption key for BYOK API keys.
 * Uses process.env.BYOK_ENCRYPTION_KEY (or falls back to SHA-256(JWT_SECRET) in local dev).
 */
function getEncryptionKey() {
  const configured = process.env.BYOK_ENCRYPTION_KEY;
  if (configured && configured.length >= 32) {
    // Support 64-char hex or arbitrary string hashed to 32 bytes
    if (/^[0-9a-fA-F]{64}$/.test(configured)) {
      return Buffer.from(configured, "hex");
    }
    return crypto.createHash("sha256").update(configured).digest();
  }

  const fallbackSeed = process.env.JWT_SECRET;
  if (!fallbackSeed) {
    throw new Error("Encryption secret unavailable: configure BYOK_ENCRYPTION_KEY.");
  }
  return crypto.createHash("sha256").update(`nova_byok_key:${fallbackSeed}`).digest();
}

/**
 * Encrypt sensitive user secret using AES-256-GCM.
 * Returns base64 payload "iv:authTag:ciphertext".
 */
function encryptSecret(plaintext) {
  if (!plaintext || typeof plaintext !== "string") return "";
  const trimmed = plaintext.trim();
  if (!trimmed) return "";

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypt AES-256-GCM payload created by encryptSecret().
 */
function decryptSecret(payload) {
  if (!payload || typeof payload !== "string") return "";
  const parts = payload.split(":");
  if (parts.length !== 3) return "";

  try {
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch (err) {
    console.warn("[crypto] Failed to decrypt BYOK payload:", err.message);
    return "";
  }
}

/**
 * Create a safe non-reversible display mask for API keys (e.g., "AIza...9f2a").
 */
function maskApiKey(secret) {
  if (!secret || typeof secret !== "string") return "";
  const s = secret.trim();
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 4)}...${s.slice(-4)}`;
}

module.exports = {
  encryptSecret,
  decryptSecret,
  maskApiKey
};
