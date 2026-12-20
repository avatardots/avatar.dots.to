import { api } from "./api.mjs";
export default {
  build: { outDir: "site" },
  plugins: [
    {
      name: "avatars",
      configureServer(server) {
        server.middlewares.use((req, res, next) => api(req, res) || next());
      },
    },
  ],
};
