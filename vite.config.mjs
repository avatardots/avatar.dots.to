import { readFileSync } from "node:fs";
import { api } from "./api.mjs";
export default {
  build: {
    outDir: "site",
    rollupOptions: { input: ["index.html", "developers.html"] },
  },
  plugins: [
    {
      name: "avatars",
      configureServer(server) {
        server.middlewares.use("/sdk.js", (_, res) => {
          res.setHeader("Content-Type", "text/javascript");
          res.end(readFileSync("site/sdk.js"));
        });
        server.middlewares.use((req, res, next) => api(req, res) || next());
      },
    },
  ],
};
