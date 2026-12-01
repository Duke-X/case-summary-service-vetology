import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // pass /cases requests on to the API server
    proxy: { "/cases": "http://localhost:3000" },
  },
});
