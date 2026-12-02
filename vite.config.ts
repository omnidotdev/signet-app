import { SECURITY_HEADERS } from "@omnidotdev/providers/server";
import { appBuildId } from "@omnidotdev/thornberry/app-update-vite";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { nitroV2Plugin } from "@tanstack/nitro-v2-vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import mkcert from "vite-plugin-mkcert";
import viteTsConfigPaths from "vite-tsconfig-paths";

/**
 * Vite configuration.
 * @see https://vite.dev/config
 */
const config = defineConfig(({ command }) => ({
  server: {
    port: 3000,
    host: "0.0.0.0",
  },
  plugins: [
    // Build id an open tab compares with the deployed one (AppUpdateNotice)
    appBuildId(),
    devtools(),
    // use `mkcert` in development
    command === "serve" && mkcert(),
    nitroV2Plugin({
      preset: "node-server",
      // Inline srvx to avoid module resolution issues with Bun runtime;
      // inline better-auth so nitro traces its subpath exports (e.g.
      // `@better-auth/utils/random`), which externalizing drops at build time.
      // Inline the TanStack SSR core packages too: externalizing
      // `@tanstack/router-core/ssr/server` makes nitro emit a broken
      // cross-chunk re-export of `attachRouterServerSsrUtils`, crashing SSR on
      // the first request
      externals: {
        inline: [
          "srvx",
          "better-auth",
          "@better-auth",
          "@tanstack/router-core",
          "@tanstack/start-server-core",
          "@tanstack/start-client-core",
        ],
      },
      routeRules: {
        "/**": {
          headers: {
            ...SECURITY_HEADERS,
            "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
            "Cache-Control": "public, max-age=0, must-revalidate",
          },
        },
        // The in-app document viewer frames this same-origin endpoint, so it
        // needs SAMEORIGIN instead of the global DENY (which forbids all
        // framing). Cross-origin framing stays blocked, so clickjacking
        // protection holds; every other route keeps DENY
        "/api/signet/documents/**": {
          headers: {
            "X-Frame-Options": "SAMEORIGIN",
          },
        },
      },
    }),
    viteTsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
    // share images (`src/assets/og`) are served byte for byte: imagetools would
    // re-encode them, and a hand-designed share image must keep its pixels
    imagetools({ exclude: ["public/**/*", /\/src\/assets\/og\//] }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
}));

export default config;
