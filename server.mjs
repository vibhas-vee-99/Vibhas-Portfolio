import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = fileURLToPath(new URL("./dist", import.meta.url));
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
  ".webp": "image/webp"
};
const verifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

export function createPortfolioServer(env = process.env) {
  const { TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, TURNSTILE_HOSTNAME, CONTACT_PHONE, CONTACT_BACKUP_EMAIL } = env;
  const contacts = new Map([
    ["/api/contact-phone", {
      kind: "phone", value: CONTACT_PHONE, format: /^\+[1-9]\d{7,14}$/
    }],
    ["/api/contact-email", {
      kind: "email", value: CONTACT_BACKUP_EMAIL, format: /^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/
    }]
  ]);

  async function handleContact(request, response, { kind, value, format }) {
    if (request.method !== "GET" && request.method !== "POST") {
      response.setHeader("Allow", "GET, POST");
      return json(response, 405, { error: "Method not allowed" });
    }
    if (!TURNSTILE_SITE_KEY || !TURNSTILE_SECRET_KEY || !TURNSTILE_HOSTNAME || !format.test(value ?? "")) {
      return json(response, 503, { error: "Contact verification is unavailable" });
    }
    if (request.method === "GET") return json(response, 200, { siteKey: TURNSTILE_SITE_KEY });

    let body = "";
    let length = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      if (length > 8192) {
        request.resume();
        return json(response, 413, { error: "Request is too large" });
      }
      body += chunk.toString();
    }
    let token;
    try {
      token = JSON.parse(body)?.token;
    } catch {
      return json(response, 400, { error: "Invalid request" });
    }
    if (typeof token !== "string" || !token.trim() || token.length > 2048) {
      return json(response, 400, { error: "Verification token is required" });
    }

    try {
      const verification = await fetch(verifyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: TURNSTILE_SECRET_KEY, response: token }),
        signal: AbortSignal.timeout(8000)
      });
      if (!verification.ok) return json(response, 502, { error: "Verification service unavailable" });
      const result = await verification.json();
      if (result?.success !== true || result.hostname !== TURNSTILE_HOSTNAME ||
          result.action !== `reveal_${kind}`) {
        return json(response, 403, { error: "Verification failed" });
      }
      return json(response, 200, { [kind]: value });
    } catch {
      return json(response, 502, { error: "Verification service unavailable" });
    }
  }

  return createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      const contact = contacts.get(pathname);
      if (contact) return await handleContact(request, response, contact);
      if (request.method !== "GET" && request.method !== "HEAD") {
        response.setHeader("Allow", "GET, HEAD");
        return json(response, 405, { error: "Method not allowed" });
      }
      const file = resolve(publicDir, `.${pathname === "/" ? "/index.html" : decodeURIComponent(pathname)}`);
      const type = mimeTypes[extname(file)];
      if (!file.startsWith(publicDir + sep) || !type) return json(response, 404, { error: "Not found" });
      const content = await readFile(file);
      response.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
      response.end(request.method === "HEAD" ? undefined : content);
    } catch (error) {
      if (!response.headersSent) {
        const status = error.code === "ENOENT" || error.code === "ENOTDIR" ? 404 : 500;
        json(response, status, { error: status === 404 ? "Not found" : "Request failed" });
      } else {
        response.end();
      }
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 8175);
  createPortfolioServer().listen(port, host, () => {
    console.log(`Portfolio is running at http://${host}:${port}/`);
  });
}
