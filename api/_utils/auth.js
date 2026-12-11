const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === "nova-ai-super-secret-jwt-key-2026") {
    throw new Error("Server security misconfiguration: JWT_SECRET environment variable is missing or insecure.");
  }
  return secret;
}

function verifyToken(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized: Missing or invalid token");
  }
  
  const token = authHeader.split(" ")[1];
  if (!token) {
    throw new Error("Unauthorized: Malformed authorization header");
  }

  const secret = getJwtSecret();
  return jwt.verify(token, secret, { algorithms: ["HS256"] });
}

module.exports = { verifyToken, getJwtSecret };
