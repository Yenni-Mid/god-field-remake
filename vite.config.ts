import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "web",
  plugins: [react()],
  build: {
    outDir: "../dist",
    emptyOutDir: true
  },
  server: {
    port: 5173,
    fs: {
      allow: [".."]
    },
    proxy: {
      "/ws": {
        target: "ws://localhost:3001",
        ws: true
      },
      "/health": {
        target: "http://localhost:3001"
      }
    }
  }
});
