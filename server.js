// Forkcast local server: static UI + a tiny JSON state API. No framework, binds to localhost only.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { APP_DIR, IS_SEA, embedded } from "./lib/paths.js";
import { readState, writeState } from "./lib/store.js";

const PUBLIC = path.join(APP_DIR, "public");
const START_PORT = Number(process.env.PORT) || 5318;
const HOST = "127.0.0.1";
const MAX_BODY = 5 * 1024 * 1024;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

let port = START_PORT;
// Only accept requests addressed to localhost that come from this page (blocks other websites).
const sameOrigin = (req) => {
  const okHost = new RegExp(`^(localhost|127\\.0\\.0\\.1):${port}$`).test(req.headers.host || "");
  const o = req.headers.origin;
  return okHost && (!o || o === `http://${req.headers.host}`);
};
const send = (res, code, body, type = "application/json") => { res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(body); };

function body(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on("data", (c) => { n += c.length; if (n > MAX_BODY) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (!sameOrigin(req)) return send(res, 403, '{"error":"forbidden"}');
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/state") {
      if (req.method === "GET") return send(res, 200, JSON.stringify(readState()));
      if (req.method === "PUT") { writeState(JSON.parse(await body(req))); return send(res, 200, '{"ok":true}'); }
      return send(res, 405, '{"error":"method"}');
    }
    if (req.method !== "GET") return send(res, 405, "Method not allowed", "text/plain");
    const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (!/^[\w.-]+$/.test(name) || name.includes("..")) return send(res, 404, "Not found", "text/plain");
    const data = IS_SEA ? embedded(name) : fs.existsSync(path.join(PUBLIC, name)) ? fs.readFileSync(path.join(PUBLIC, name)) : null;
    if (!data) return send(res, 404, "Not found", "text/plain");
    send(res, 200, data, TYPES[path.extname(name)] || "application/octet-stream");
  } catch (e) { send(res, 500, JSON.stringify({ error: String(e.message || e) })); }
});

function openBrowser(url) {
  if (process.env.NO_OPEN) return;
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  try { spawn(cmd, args, { detached: true, stdio: "ignore" }).on("error", () => {}).unref(); } catch { /* user can open the URL by hand */ }
}

function listen() {
  server.once("error", (e) => {
    if (e.code === "EADDRINUSE" && port < START_PORT + 20) { port++; listen(); } else { console.error("Could not start:", e.message); process.exit(1); }
  });
  server.listen(port, HOST, () => {
    const url = `http://localhost:${port}`;
    console.log(`Forkcast is running at ${url}\nYour data is saved in ${path.join(APP_DIR, "data")}\nClose this window to stop.`);
    openBrowser(url);
  });
}
listen();
