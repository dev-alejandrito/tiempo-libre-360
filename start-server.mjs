import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import serverEntry from "./.output/server/index.mjs";

const port = Number(process.env.PORT || 8080);
const host = "0.0.0.0";
const publicDir = path.resolve(".output/public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || `${host}:${port}`}`);
    const safeRelPath = decodeURIComponent(url.pathname).replace(/\/+/, "");
    const staticPath = path.join(publicDir, safeRelPath);

    if (
      safeRelPath &&
      staticPath.startsWith(publicDir) &&
      fs.existsSync(staticPath) &&
      fs.statSync(staticPath).isFile()
    ) {
      const ext = path.extname(staticPath).toLowerCase();
      res.writeHead(200, { "content-type": mimeTypes[ext] || "application/octet-stream" });
      fs.createReadStream(staticPath).pipe(res);
      return;
    }

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) headers.set(k, v.join(", "));
      else if (typeof v === "string") headers.set(k, v);
    }

    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    const request = new Request(url.toString(), {
      method: req.method,
      headers,
      body: hasBody ? req : undefined,
      duplex: hasBody ? "half" : undefined,
    });

    const response = await serverEntry.fetch(request, process.env, {});
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "content-encoding") {
        res.setHeader(key, value);
      }
    });

    if (response.body) {
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } else {
      res.end();
    }
  } catch (err) {
    console.error("Server error:", err);
    res.statusCode = 500;
    res.end("Internal Server Error");
  }
});

server.listen(port, host, () => {
  console.log(`Tiempo Libre 360 listening on http://${host}:${port}`);
});
