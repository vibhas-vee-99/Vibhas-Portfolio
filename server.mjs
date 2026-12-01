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

function json(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

export function createPortfolioServer() {
  return createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, "http://localhost");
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
