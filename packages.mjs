// Build six independently installable archives from the same tsc output.
import {
  mkdir,
  mkdtemp,
  readFile,
  writeFile,
  rm,
  copyFile,
} from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const version = "1.0.0";
const modules = {
  core: [
    "index",
    "art",
    "catalog",
    "collections",
    "companion",
    "critters",
    "hair",
    "shells",
    "vector",
    "loop",
  ],
  alive: [
    "alive",
    "behavior",
    "speech",
    "rig",
    "companion-rig",
    "timeline",
    "lips",
  ],
  react: ["react", "alive-react"],
  vue: ["vue"],
  svelte: ["svelte"],
  element: ["element"],
};
const peers = {
  react: { react: ">=18" },
  vue: { vue: "^3.5.0" },
  svelte: { svelte: "^5.0.0" },
};
const owner = new Map(
  Object.entries(modules).flatMap(([pkg, names]) =>
    names.map((name) => [name, pkg]),
  ),
);
const out = join(process.cwd(), "packages-out");
await mkdir(out, { recursive: true });
const tmp = await mkdtemp(join(out, "build-"));
try {
  for (const [pkg, names] of Object.entries(modules)) {
    const dir = join(tmp, pkg);
    await mkdir(dir);
    const dependencies = {};
    for (const ext of ["js", "d.ts"]) {
      for (const file of names) {
        const code = await readFile("dist/" + file + "." + ext, "utf8");
        const rewritten = code.replace(
          /"\.\/([\w-]+)\.js"/g,
          (path, module) => {
            const target = owner.get(module);
            if (!target) throw Error("Unmapped module " + module);
            if (pkg === target) return path;
            const dep = "@avatardots/" + target;
            dependencies[dep] = version;
            return JSON.stringify(dep);
          },
        );
        await writeFile(join(dir, file + "." + ext), rewritten);
      }
      const entries =
        pkg === "core"
          ? ["index", "loop"]
          : pkg === "react"
            ? names
            : [names[0]];
      await writeFile(
        join(dir, "entry." + ext),
        entries.map((file) => 'export * from "./' + file + '.js";').join("\n"),
      );
    }
    await writeFile(
      join(dir, "package.json"),
      JSON.stringify(
        {
          name: "@avatardots/" + pkg,
          version,
          type: "module",
          types: "./entry.d.ts",
          exports: { ".": { types: "./entry.d.ts", import: "./entry.js" } },
          repository: "github:avatardots/avatar.dots.to",
          homepage: "https://avatar.dots.to/developers.html",
          dependencies,
          peerDependencies: peers[pkg],
        },
        null,
        2,
      ),
    );
    await copyFile("docs/developers.md", join(dir, "README.md"));
    execFileSync(
      "npm",
      ["pack", "--silent", "--ignore-scripts", "--pack-destination", out],
      { cwd: dir, stdio: "inherit" },
    );
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
