import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (mode === "production" && (
    env.VITE_PADDLE_LIVE_ENABLED !== "true" ||
    !/^live_[A-Za-z0-9_]+$/.test(env.VITE_PADDLE_LIVE_CLIENT_TOKEN || "") ||
    !/^pri_[a-z0-9]{26}$/.test(env.VITE_PADDLE_LIVE_PRICE_CLEANORA || "")
  )) {
    throw new Error("Production build blocked: configure the approved live Paddle client token, Cleanora price ID and enabled flag.");
  }
  return ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },

  build: {
    minify: "esbuild",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom", "react-helmet-async"],
          animation: ["framer-motion"],
          charts: ["recharts"],
        },
      },
    },
  },
  
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  });
});

