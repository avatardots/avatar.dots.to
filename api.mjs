import { generateLoop, loops } from "./dist/loop.js";
import {
  generateAvatar,
  parse,
  colors,
  parts,
  traitNames,
} from "./dist/index.js";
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
    if (
      !["/api/avatar.svg", "/api/avatar.png", "/api/avatar.jpg"].includes(
        pathname,
      )
    ) {
      res.writeHead(404).end();
      return true;
    }
    const o = q.has("config")
      ? parse(q.get("config"))
      : { colors: {}, features: {} };
    let alive = false,
      motions;
    for (const [k, v] of q) {
      if (k === "config") continue;
      if (k === "alive" && ["true", "false"].includes(v)) {
        alive = v === "true";
        continue;
      }
      if (k === "motions") {
        motions = v.split(",");
        if (!motions.every((m) => loops.includes(m))) throw Error();
        continue;
      }
      if (["seed", "collection", "style", "shape", "background"].includes(k))
        o[k] = v;
      else if (["version", "offset", "size"].includes(k)) {
        // Number() would accept a blank value as zero, and hex or exponents.
        if (!/^-?\d+$/.test(v)) throw Error();
        o[k] = Number(v);
      } else if (k === "animated" && ["true", "false"].includes(v))
        o.animated = v === "true";
      else if (
        parts.includes(k) ||
        traitNames.includes(k) ||
        k === "expression"
      )
        o.features[k] = v;
      else if (k.startsWith("color.") && colors.includes(k.slice(6)))
        o.colors[k.slice(6)] = v;
      else throw Error();
    }
    const png = pathname.endsWith(".png");
    const jpg = pathname.endsWith(".jpg");
    if (png || jpg) o.animated = false;
    const svg =
      alive && !jpg && !png ? generateLoop(o, motions) : generateAvatar(o);
    const body = jpg
      ? await sharp(Buffer.from(svg))
          .flatten({ background: "#ffffff" })
          .jpeg({ quality: 94 })
          .toBuffer()
      : png
        ? await sharp(Buffer.from(svg)).png().toBuffer()
        : svg;
    res
      .writeHead(200, {
        "Content-Type": jpg
          ? "image/jpeg"
          : png
            ? "image/png"
            : "image/svg+xml",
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
