import { build } from "vite";
await build({
  configFile: false,
  build: {
    lib: {
      entry: "web/sdk.ts",
      formats: ["iife"],
      name: "DotsAvatar",
      fileName: () => "sdk.js",
    },
    outDir: "site",
    emptyOutDir: false,
  },
});
