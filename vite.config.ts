import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { api } from "./api";
export default defineConfig({
  optimizeDeps: { include: ["exceljs", "qrcode"] },
  plugins: [
    vue(),
    {
      name: "warehouse-api",
      configureServer(server) {
        server.middlewares.use(api);
      },
      configurePreviewServer(server) {
        server.middlewares.use(api);
      },
    },
  ],
});
