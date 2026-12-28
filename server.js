import { pathToFileURL } from "node:url";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { reconcile } from "./src/rules.js";
export const server = createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/api/reconcile") {
    res.setHeader("Content-Type", "application/json");
    try {
      let csv = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        csv += chunk;
        if (csv.length > 250000) {
          res.writeHead(413).end(JSON.stringify({ error: "File too large" }));
          return;
        }
      }
      res.end(JSON.stringify(reconcile(csv)));
    } catch (e) {
      res.writeHead(400).end(JSON.stringify({ error: e.message }));
    }
    return;
  }
  if (req.method === "GET" && ["/", "/app.js", "/app.css"].includes(req.url)) {
    try {
      const body = await readFile(
        "dist" + (req.url === "/" ? "/index.html" : req.url),
      );
      res
        .writeHead(200, {
          "Content-Type":
            req.url === "/"
              ? "text/html"
              : req.url.endsWith("css")
                ? "text/css"
                : "text/javascript",
        })
        .end(
          req.url === "/"
            ? body.toString().replace("<body>", "<body data-api>")
            : body,
        );
      return;
    } catch {}
  }
  res.writeHead(404).end();
});
if (pathToFileURL(process.argv[1]).href === import.meta.url)
  server.listen(3000, "127.0.0.1");
