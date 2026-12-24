import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerBeeSalesAuthRoutes } from "./beesales-auth";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

/**
 * Builds the full BeeSales Express app (API + auth + tRPC, plus Vite dev
 * middleware or static SPA serving). Exported so the same app can run as a
 * long-lived server (`pnpm dev` / `pnpm start`) and as a Vercel serverless
 * function (see api/index.ts) without duplicating route wiring.
 */
export async function createApp() {
  const app = express();
  const server = createServer(app);
  // Trust the platform proxy so secure cookies and client IPs reflect the
  // browser-facing HTTPS origin.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  // Security headers on every response.
  // No X-Frame-Options / frame-ancestors: Manus Preview embeds the app in a
  // cross-site iframe, and framing headers would blank the preview. Frame
  // embedding is therefore allowed; auth stays protected by HttpOnly
  // SameSite=None; Secure session cookies + origin checks on mutations.
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    next();
  });
  // Tight body limits (BeeSales auth/workspace routes enforce their own
  // 64 KB cap on top of this).
  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ limit: "256kb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "beesales" }));
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  // BeeSales accounts: sign-up / sign-in / sign-out / me + per-user workspace.
  registerBeeSalesAuthRoutes(app);
  // Platform OAuth (Google/Microsoft/GitHub + Preview auto-login).
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files.
  // On Vercel (serverless) neither applies: static files are served by the
  // platform and only /api/* reaches this function (see vercel.json).
  if (process.env.VERCEL) {
    // API-only mode: unknown /api paths still get an honest JSON 404.
    app.use("*", (_req, res) => {
      res.status(404).json({ error: "Not found." });
    });
  } else if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  return { app, server };
}

async function startServer() {
  const { server } = await createApp();
  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

// Only auto-start when run directly (not when imported by the Vercel
// serverless entry or tests).
const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && import.meta.url === new URL(`file://${process.argv[1]}`).href;
  } catch {
    return false;
  }
})();

if (isMain) {
  startServer().catch(error => { console.error(error); process.exit(1); });
}

export default createApp;
