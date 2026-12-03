const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");

// Load .env if present without adding extra third-party dependencies.
function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const authRoutes = require("./routes/auth");
const publicRoutes = require("./routes/public");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = parseInt(process.env.PORT || "5000", 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";

app.use(
  cors({
    origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",").map((s) => s.trim()),
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);
app.use(express.json({ limit: "1mb" }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Optionally serve the public frontend files when running full-stack locally.
// Only explicit frontend pages and asset folders are exposed so backend/ stays private.
const FRONTEND_ROOT = path.resolve(__dirname, "..");
const ALLOWED_HTML = new Set([
  "index.html",
  "book.html",
  "connection.html",
  "track.html",
  "customer.html",
  "admin.html"
]);

app.use("/css", express.static(path.join(FRONTEND_ROOT, "css")));
app.use("/js", express.static(path.join(FRONTEND_ROOT, "js")));

app.get("/", (req, res) => {
  res.sendFile(path.join(FRONTEND_ROOT, "index.html"));
});

app.get("/:page", (req, res, next) => {
  if (ALLOWED_HTML.has(req.params.page)) {
    return res.sendFile(path.join(FRONTEND_ROOT, req.params.page));
  }
  next();
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || "Internal server error.";
  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Metro LPG Backend running on http://localhost:${PORT}`);
});
