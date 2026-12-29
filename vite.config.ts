import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "auto",
      manifest: {
        name: "Daz · Furia de Tasmania",
        short_name: "Daz",
        start_url: "/",
        display: "fullscreen",
        orientation: "landscape",
        theme_color: "#06242d",
        background_color: "#061727",
        icons: [192, 512].map((size) => ({
          src: "/icon" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
        })),
      },
      workbox: {
        globPatterns: ["**/*.{js,html,css,png,woff2,webp,mp3}"],
        maximumFileSizeToCacheInBytes: 5000000,
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
});
