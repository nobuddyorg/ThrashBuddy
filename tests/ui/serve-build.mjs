// Serves the production build of apps/ui with a stand-in API, so Lighthouse and the accessibility tests need no cluster.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGzip } from "node:zlib";

const root = fileURLToPath(
  new URL("../../apps/ui/dist/thrash-buddy/browser", import.meta.url),
);
const port = Number(process.argv[2] ?? 4173);

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};
const COMPRESSED = new Set([".css", ".html", ".js", ".svg"]);

const STATUS = {
  status: "IDLE",
  maxLoadAgents: 50,
  data: [{ filename: "test.js", lastModified: "2026-01-01T12:00:00Z" }],
};

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (pathname === "/api/status") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(STATUS));
    return;
  }
  const file = resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
  const found =
    file.startsWith(root + sep) && (await stat(file).catch(() => undefined));
  if (!found || !found.isFile()) {
    response.writeHead(404).end();
    return;
  }
  const extension = extname(file);
  response.setHeader(
    "Content-Type",
    TYPES[extension] ?? "application/octet-stream",
  );
  if (COMPRESSED.has(extension)) {
    response.setHeader("Content-Encoding", "gzip");
    await pipeline(createReadStream(file), createGzip(), response).catch(
      () => undefined,
    );
    return;
  }
  await pipeline(createReadStream(file), response).catch(() => undefined);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}/`);
});
