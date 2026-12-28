import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Project site: https://ladaman.github.io/KeepUp/
  // Without this, built assets are requested from https://ladaman.github.io/assets/…
  // which 404s and GitHub Pages answers with HTML.
  base: "/KeepUp/",
  plugins: [
    react(),
    VitePWA({
      // Ask the user before activating a new version so an open form is never reloaded away.
      registerType: "prompt",
      includeAssets: [
        "favicon.svg",
        "pwa-64x64.png",
        "apple-touch-icon-180x180.png",
      ],
      manifest: {
        id: "/KeepUp/",
        name: "KeepUp",
        short_name: "KeepUp",
        description:
          "Tasks, projects and reminders for yourself. Works offline, data stays on your device.",
        lang: "en",
        start_url: "/KeepUp/",
        scope: "/KeepUp/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#f4f5f8",
        background_color: "#f4f5f8",
        categories: ["productivity"],
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Precache the fonts the UI needs offline: Inter (Latin) and Noto Sans Georgian (Georgian letters).
        // Other subsets are cached on first use.
        globPatterns: [
          "**/*.{js,css,html,svg,png,webmanifest}",
          "**/inter-latin-*.woff2",
          "**/noto-sans-georgian-georgian-*.woff2",
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith(".woff2"),
            handler: "CacheFirst",
            options: { cacheName: "fonts", expiration: { maxEntries: 20 } },
          },
        ],
        // Adds the notificationclick handler (public/sw-notifications.js) to the generated service worker.
        importScripts: ["sw-notifications.js"],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
