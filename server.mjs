import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { api } from "./api.mjs";
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  png: "image/png",
  woff2: "font/woff2",
};
export const server = createServer(async (req, res) => {
  if (api(req, res)) return;
  const file = req.url.split("?")[0] || "/";
  try {
    if (!/^\/(?:assets\/)?[a-zA-Z0-9._-]*$/.test(file)) throw Error();
    const path = file === "/" ? "/index.html" : file;
    const data = await readFile(new URL("./site" + path, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type":
          types[path.split(".").pop()] || "application/octet-stream",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
if (import.meta.main)
  server.listen(
    Number(process.env.PORT ?? 3000),
    process.env.HOST ?? "127.0.0.1",
  );
