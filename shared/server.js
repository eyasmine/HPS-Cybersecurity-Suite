const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA_FILE = path.join(ROOT, "data", "reports.json");
const PORT = Number(process.env.PORT || 5000);
const sessions = new Map();

const users = [
  { username: "hanae", displayName: "Hanae Wazzifi", role: "analyst" },
  { username: "oumaima", displayName: "Oumaima", role: "engineer" },
  { username: "rqiya", displayName: "Rqiya", role: "employee" },
  { username: "yasmine", displayName: "Yasmine", role: "employee" }
];
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;

function readReports() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return []; }
}
function writeReports(reports) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(reports, null, 2));
}
function send(res, status, data, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(data));
}
function cookieToken(req) {
  const raw = req.headers.cookie || "";
  const match = raw.match(/(?:^|;\\s*)hps_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}
function currentUser(req) {
  const token = cookieToken(req);
  return token ? sessions.get(token) : null;
}
function bodyJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 1e6) reject(new Error("Request too large")); });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error("Invalid JSON body")); }
    });
    req.on("error", reject);
  });
}
function safeText(value, max = 2000) {
  return String(value || "").trim().slice(0, max);
}
function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) { send(res, 401, { error: "Please sign in again." }); return null; }
  return user;
}
function serveStatic(req, res, pathname) {
  let target;
  if (pathname === "/" || pathname === "/login") target = path.join(ROOT, "shared", "index.html");
  else if (pathname.startsWith("/employee-reporting/")) target = path.join(ROOT, pathname);
  else if (pathname.startsWith("/cyber-predict/")) target = path.join(ROOT, pathname);
  else if (pathname.startsWith("/shared/")) target = path.join(ROOT, pathname);
  else { res.writeHead(404); return res.end("Not found"); }

  target = path.normalize(target);
  if (target === path.join(ROOT, "shared", "server.js")) {
  res.writeHead(403);
  return res.end("Forbidden");
}
  const publicFolders = ["shared", "employee-reporting", "cyber-predict"];

if (!publicFolders.some(folder =>
  target.startsWith(path.join(ROOT, folder) + path.sep)
)) {
  res.writeHead(403);
  return res.end("Forbidden");
}
  fs.readFile(target, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const ext = path.extname(target);
    const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8" };
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream", "X-Content-Type-Options":"nosniff" });
    res.end(data);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);

  if (req.method === "GET" && pathname === "/api/health") return send(res, 200, { ok: true, prototype: true });
  try {
    if (req.method === "POST" && pathname === "/api/login") {
      const body = await bodyJson(req);
      const user = users.find(u => u.username === safeText(body.username, 60).toLowerCase());
      if (!DEMO_PASSWORD || !user || body.password !== DEMO_PASSWORD) return send(res, 401, { error: "Incorrect username or password." });
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, user);
      const redirect = user.role === "employee" ? "/employee-reporting/index.html" : "/cyber-predict/index.html";
      return send(res, 200, { user: { displayName:user.displayName, role:user.role }, redirect }, {
        "Set-Cookie": `hps_session=${token}; HttpOnly; SameSite=Lax; Path=/`
      });
    }
    if (req.method === "POST" && pathname === "/api/logout") {
      const token = cookieToken(req);
      if (token) sessions.delete(token);
      return send(res, 200, { ok:true }, { "Set-Cookie":"hps_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" });
    }
    if (req.method === "GET" && pathname === "/api/me") {
      const user = requireUser(req, res); if (!user) return;
      return send(res, 200, { displayName:user.displayName, role:user.role });
    }
    if (pathname === "/api/reports" && req.method === "GET") {
      const user = requireUser(req, res); if (!user) return;
      let reports = readReports();
      if (user.role === "employee") reports = reports.filter(r => r.reporter === user.displayName);
      return send(res, 200, reports.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
    }
    if (pathname === "/api/reports" && req.method === "POST") {
      const user = requireUser(req, res); if (!user) return;
      if (user.role !== "employee") return send(res, 403, { error:"Only employee accounts can submit employee reports." });
      const body = await bodyJson(req);
      const title = safeText(body.title, 120);
      const description = safeText(body.description, 3000);
      const category = safeText(body.category, 60);
      if (!title || !description || !category) return send(res, 400, { error:"Please complete the required fields." });
      const report = {
        id: `INC-${Date.now().toString().slice(-7)}`,
        title, description, category, severity: ["Low","Medium","High","Critical"].includes(body.severity) ? body.severity : "Medium",
        reporter: user.displayName, status:"New", createdAt:new Date().toISOString()
      };
      const reports = readReports(); reports.push(report); writeReports(reports);
      return send(res, 201, report);
    }
    if (pathname.startsWith("/api/reports/") && req.method === "PATCH") {
      const user = requireUser(req, res); if (!user) return;
      if (!["analyst","engineer"].includes(user.role)) return send(res, 403, { error:"Analyst or engineer access required." });
      const id = pathname.split("/").pop();
      const body = await bodyJson(req);
      const allowed = ["New","Under Review","Escalated","Resolved"];
      if (!allowed.includes(body.status)) return send(res, 400, { error:"Invalid status." });
      const reports = readReports();
      const report = reports.find(r => r.id === id);
      if (!report) return send(res, 404, { error:"Report not found." });
      report.status = body.status;
      report.updatedAt = new Date().toISOString();
      writeReports(reports);
      return send(res, 200, report);
    }
    if (req.method === "GET" || req.method === "HEAD") {
  return serveStatic(req, res, pathname);
}
    return send(res, 404, { error:"Endpoint not found." });
  } catch (err) {
    return send(res, 500, { error: err.message || "Server error." });
  }
});
server.listen(PORT, '0.0.0.0', () => {
    console.log(`HPS Cybersecurity Suite running on port ${PORT}`);
});
