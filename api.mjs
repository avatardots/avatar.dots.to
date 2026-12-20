import { generateAvatar, parse, colors, parts } from "./dist/index.js";
import sharp from "sharp";
export function api(req, res) {
  if (!req.url.startsWith("/api/")) return false;
  render(req, res);
  return true;
}
export async function render(req, res) {
  try {
    if (req.url.length > 6000) throw Error();
    const { pathname, searchParams: q } = new URL(req.url, "http://localhost");
    if (!["/api/avatar.svg", "/api/avatar.png"].includes(pathname)) {
      res.writeHead(404).end();
      return true;
    }
    const o = q.has("config")
      ? parse(q.get("config"))
      : { colors: {}, features: {} };
    for (const [k, v] of q) {
      if (k === "config") continue;
      if (["seed", "style", "shape", "background"].includes(k)) o[k] = v;
      else if (["version", "offset", "size"].includes(k)) o[k] = Number(v);
      else if (k === "animated" && ["true", "false"].includes(v))
        o.animated = v === "true";
      else if (parts.includes(k) || k === "expression") o.features[k] = v;
      else if (k.startsWith("color.") && colors.includes(k.slice(6)))
        o.colors[k.slice(6)] = v;
      else throw Error();
    }
    const png = pathname.endsWith(".png");
    if (png) o.animated = false;
    const svg = generateAvatar(o);
    const body = png ? await sharp(Buffer.from(svg)).png().toBuffer() : svg;
    res
      .writeHead(200, {
        "Content-Type": png ? "image/png" : "image/svg+xml",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      })
      .end(body);
  } catch {
    res
      .writeHead(400, { "Content-Type": "text/plain" })
      .end("Invalid avatar options");
  }
  return true;
}
