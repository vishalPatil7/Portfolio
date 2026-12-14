import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The résumé link is the one value that comes from the environment:
// VITE_RESUME_URL, set in .env locally or in the host's build settings.
// A production build without it would publish a site with no résumé link, so
// that build stops with a message instead. The dev server only warns.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (!env.VITE_RESUME_URL) {
    const message =
      "VITE_RESUME_URL is not set. Add it to .env (see .env.example), or to the build environment of the host.";
    if (mode === "production") throw new Error(message);
    console.warn(`\n[portfolio] ${message}\n`);
  }
  return { plugins: [react(), tailwindcss()] };
});
