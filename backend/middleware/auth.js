const crypto = require("crypto");

const SECRET = process.env.TOKEN_SECRET || "metro-lpg-dev-secret-change-me";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function sign(encodedPayload) {
  return crypto
    .createHmac("sha256", SECRET)
    .update(encodedPayload)
    .digest("base64url");
}

function createToken(payload) {
  const body = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch (err) {
    return null;
  }
}

function extractBearer(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim();
}

function requireAdmin(req, res, next) {
  const payload = verifyToken(extractBearer(req));
  if (!payload || payload.role !== "admin") {
    return res.status(401).json({ error: "Unauthorized. Please log in as admin." });
  }
  req.admin = payload;
  next();
}

function requireCustomer(req, res, next) {
  const payload = verifyToken(extractBearer(req));
  if (!payload || payload.role !== "customer") {
    return res.status(401).json({ error: "Unauthorized. Please sign in to the customer portal." });
  }
  req.customer = payload;
  next();
}

module.exports = {
  createToken,
  verifyToken,
  requireAdmin,
  requireCustomer
};
