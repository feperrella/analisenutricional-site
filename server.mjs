/**
 * Static server for dist/. No dependencies, so the same file runs on Node and Bun.
 * UQBITZ starts this with `bun run start` or `npm start` and checks PORT (default 3000).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "dist");
const HOST = "0.0.0.0";
const PORT = Number.parseInt(process.env.PORT ?? "3000", 10) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".pdf": "application/pdf",
};

const BLOCKED = new Set(["_redirects", "_headers"]);
const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);

let realRoot = null;
try {
  realRoot = fs.realpathSync(DIST);
} catch {
  realRoot = null;
}

function contentType(file) {
  return TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
}

function setHeader(headers, name, value) {
  const lower = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) delete headers[key];
  }
  headers[name] = value;
}

function patternToRegExp(pattern) {
  const body = pattern
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}$`);
}

function compilePath(pattern) {
  if (!/[*:]/.test(pattern)) return { exact: pattern };
  const names = [];
  let source = "^";
  for (const bit of pattern.split(/(\*|:[\w]+)/)) {
    if (!bit) continue;
    if (bit === "*") {
      names.push("splat");
      source += "(.*)";
    } else if (bit.startsWith(":")) {
      names.push(bit.slice(1));
      source += "([^/]+)";
    } else {
      source += bit.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  return { names, re: new RegExp(`${source}$`) };
}

function loadRedirects() {
  if (!realRoot) return [];
  let text;
  try {
    text = fs.readFileSync(path.join(realRoot, "_redirects"), "utf8");
  } catch {
    return [];
  }
  const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2 || parts.length > 3) {
      console.warn(`skipping redirect: ${line}`);
      continue;
    }
    const status = Number.parseInt(parts[2] ?? "301", 10);
    if (!Number.isInteger(status)) {
      console.warn(`skipping redirect: ${line}`);
      continue;
    }
    rules.push({
      from: compilePath(parts[0]),
      to: parts[1],
      status,
    });
  }
  return rules;
}

function loadHeaderRules() {
  if (!realRoot) return [];
  let text;
  try {
    text = fs.readFileSync(path.join(realRoot, "_headers"), "utf8");
  } catch {
    return [];
  }
  const rules = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (/^\s/.test(raw)) {
      if (!current) continue;
      const line = raw.trim();
      const idx = line.indexOf(":");
      if (idx <= 0) continue;
      const name = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim();
      if (!name || /[\r\n]/.test(value)) continue;
      setHeader(current.headers, name, value);
      continue;
    }
    current = { re: patternToRegExp(raw.trim()), headers: {} };
    rules.push(current);
  }
  return rules;
}

const redirects = loadRedirects();
const headerRules = loadHeaderRules();

function headersFor(pathname) {
  const headers = {};
  for (const rule of headerRules) {
    if (!rule.re.test(pathname)) continue;
    for (const [name, value] of Object.entries(rule.headers)) {
      setHeader(headers, name, value);
    }
  }
  return headers;
}

function fillTemplate(target, names, match) {
  let out = target;
  names.forEach((name, index) => {
    out = out.split(`:${name}`).join(match[index + 1] ?? "");
  });
  return out;
}

function findRedirect(pathname) {
  for (const rule of redirects) {
    if (rule.from.exact !== undefined) {
      if (rule.from.exact !== pathname) continue;
      return { status: rule.status, target: rule.to };
    }
    const match = rule.from.re.exec(pathname);
    if (!match) continue;
    return {
      status: rule.status,
      target: fillTemplate(rule.to, rule.from.names, match),
    };
  }
  return null;
}

function locationFor(target, search) {
  const extra = /[\r\n]/.test(search) ? "" : search;
  if (/^https?:\/\//i.test(target)) {
    return target.includes("?") ? target : target + extra;
  }
  const pathOnly = target.startsWith("/") ? target : `/${target}`;
  return pathOnly.includes("?") ? pathOnly : pathOnly + extra;
}

function isInside(candidate) {
  if (!realRoot) return false;
  const rel = path.relative(realRoot, candidate);
  if (rel === "") return true;
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return false;
  return true;
}

function asFile(file) {
  if (BLOCKED.has(path.basename(file))) return null;
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  let real;
  try {
    real = fs.realpathSync(file);
  } catch {
    return null;
  }
  if (!isInside(real)) return null;
  return { file: real, size: stat.size };
}

function resolveFile(pathname) {
  if (!realRoot) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const relative = decoded.replace(/\\/g, "/").replace(/^\/+/, "");
  const candidate = path.resolve(realRoot, relative);
  if (!isInside(candidate) || BLOCKED.has(path.basename(candidate))) return null;

  let stat = null;
  try {
    stat = fs.statSync(candidate);
  } catch {
    stat = null;
  }
  if (stat?.isDirectory()) return asFile(path.join(candidate, "index.html"));
  if (stat?.isFile()) return asFile(candidate);
  if (!path.extname(candidate)) return asFile(path.join(candidate, "index.html"));
  return null;
}

function parseRange(header, size) {
  if (!header || header.includes(",")) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return { error: true };
  let start;
  let end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (!Number.isInteger(suffix) || suffix <= 0) return { error: true };
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Number(match[2]);
    if (Number.isInteger(end) && end >= size) end = size - 1;
  }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= size || start > end) {
    return { error: true };
  }
  return { start, end };
}

function writeBody(req, res, status, headers, body) {
  setHeader(headers, "Content-Length", String(body.length));
  res.writeHead(status, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sendRedirect(req, res, pathname, status, location) {
  const headers = headersFor(pathname);
  setHeader(headers, "Location", location);
  setHeader(headers, "Content-Type", "text/html; charset=utf-8");
  const body = Buffer.from(
    `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Página movida</title></head><body><p>Esta página mudou de endereço. <a href="${escapeHtml(location)}">Continuar</a>.</p></body></html>`,
  );
  writeBody(req, res, status, headers, body);
}

function streamFile(req, res, file, range) {
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  const stream = fs.createReadStream(file, range ? { start: range.start, end: range.end } : undefined);
  stream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Internal error\n");
    } else {
      res.destroy();
    }
  });
  res.on("error", () => stream.destroy());
  stream.pipe(res);
}

function sendFile(req, res, pathname, found, status = 200) {
  const headers = headersFor(pathname);
  setHeader(headers, "Content-Type", contentType(found.file));
  setHeader(headers, "Accept-Ranges", "bytes");
  const rangeHeader = Array.isArray(req.headers.range) ? req.headers.range[0] : req.headers.range;
  if (status === 200 && rangeHeader) {
    const range = parseRange(rangeHeader, found.size);
    if (range?.error) {
      setHeader(headers, "Content-Range", `bytes */${found.size}`);
      writeBody(req, res, 416, headers, Buffer.alloc(0));
      return;
    }
    if (range) {
      setHeader(headers, "Content-Range", `bytes ${range.start}-${range.end}/${found.size}`);
      setHeader(headers, "Content-Length", String(range.end - range.start + 1));
      res.writeHead(206, headers);
      streamFile(req, res, found.file, range);
      return;
    }
  }
  setHeader(headers, "Content-Length", String(found.size));
  res.writeHead(status, headers);
  streamFile(req, res, found.file, null);
}

function sendNotFound(req, res, pathname) {
  const missing = resolveFile("/404.html");
  if (!missing) {
    const headers = headersFor(pathname);
    setHeader(headers, "Content-Type", "text/plain; charset=utf-8");
    writeBody(req, res, 404, headers, Buffer.from("Not found\n"));
    return;
  }
  sendFile(req, res, pathname, missing, 404);
}

function requestPath(req) {
  const raw = req.url || "/";
  let url;
  try {
    url = new URL(raw, "http://127.0.0.1");
  } catch {
    return null;
  }
  return url;
}

function handle(req, res) {
  const url = requestPath(req);
  if (!url) {
    writeBody(req, res, 400, { "Content-Type": "text/plain; charset=utf-8" }, Buffer.from("Bad request\n"));
    return;
  }
  let pathname = url.pathname;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const headers = headersFor(pathname);
    setHeader(headers, "Allow", "GET, HEAD");
    setHeader(headers, "Content-Type", "text/plain; charset=utf-8");
    writeBody(req, res, 405, headers, Buffer.from("Method not allowed\n"));
    return;
  }

  const rule = findRedirect(pathname);
  if (rule && REDIRECT_STATUS.has(rule.status)) {
    sendRedirect(req, res, pathname, rule.status, locationFor(rule.target, url.search));
    return;
  }
  if (rule?.status === 404) {
    sendNotFound(req, res, pathname);
    return;
  }
  if (rule?.status === 200) {
    try {
      pathname = new URL(rule.target, "http://127.0.0.1").pathname;
    } catch {
      sendNotFound(req, res, pathname);
      return;
    }
  }

  const found = resolveFile(pathname);
  if (!found) {
    sendNotFound(req, res, pathname);
    return;
  }
  sendFile(req, res, pathname, found, 200);
}

const server = http.createServer((req, res) => {
  req.on("error", () => {});
  res.on("error", () => {});
  try {
    handle(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Internal error\n");
    } else {
      res.destroy();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
