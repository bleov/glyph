import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { config } from "dotenv";
import path from "path";

config({
  quiet: true
});

const allowedHostsString = process.env.DEV_ALLOWED_HOSTS;
let allowedHosts: string[] = [];
if (allowedHostsString) {
  allowedHosts = allowedHostsString.split(",");
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: allowedHosts,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3001",
        ws: true
      },
      "/_": {
        target: "http://127.0.0.1:3001"
      }
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  }
});
