import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { SvelteKitPWA } from "@vite-pwa/sveltekit";
import { defineConfig } from "vite";
import { generateSW } from "workbox-build";

const staticAdapter = adapter({ fallback: "index.html", strict: false });
const maximumFileSizeToCacheInBytes = 8_000_000;

export default defineConfig({
    build: { target: "es2022", cssMinify: "lightningcss" },
    plugins: [
        tailwindcss(),
        sveltekit({
            adapter: {
                ...staticAdapter,
                async adapt(builder) {
                    await staticAdapter.adapt(builder);
                    const { warnings } = await generateSW({
                        globDirectory: "build",
                        globPatterns: [
                            "**/*.{css,html,ico,js,json,png,svg,woff,woff2}",
                        ],
                        swDest: "build/sw.js",
                        maximumFileSizeToCacheInBytes,
                        navigateFallback: "index.html",
                        clientsClaim: true,
                        skipWaiting: true,
                    });
                    for (const warning of warnings) builder.log.warn(warning);
                    await builder.compress("build");
                },
            },
            paths: { relative: true },
            preprocess: vitePreprocess(),
        }),
        SvelteKitPWA({
            registerType: "autoUpdate",
            includeAssets: [
                "favicon.ico",
                "apple-touch-icon.png",
                "pwa-192x192.png",
                "pwa-512x512.png",
                "pwa-maskable-192x192.png",
                "pwa-maskable-512x512.png",
            ],
            workbox: { maximumFileSizeToCacheInBytes },
            manifest: {
                name: "AniBridge",
                short_name: "AniBridge",
                icons: [
                    {
                        src: "pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                        purpose: "any",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "any",
                    },
                    {
                        src: "pwa-maskable-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                        purpose: "maskable",
                    },
                    {
                        src: "pwa-maskable-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
                start_url: "./",
                scope: "./",
                display: "standalone",
                background_color: "#05070d",
                theme_color: "#020618",
                description:
                    "The smart way to keep your anime lists perfectly synchronized.",
            },
        }),
    ],
    server: {
        proxy: {
            "/api": { target: "http://localhost:4848", changeOrigin: true },
            "/docs": { target: "http://localhost:4848", changeOrigin: true },
            "/healthz": { target: "http://localhost:4848", changeOrigin: true },
            "/livez": { target: "http://localhost:4848", changeOrigin: true },
            "/readyz": { target: "http://localhost:4848", changeOrigin: true },
            "/ws": { target: "http://localhost:4848", changeOrigin: true, ws: true },
        },
    },
});
