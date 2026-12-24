import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    // Keep the file-serving limits of vite.config.ts; only the options above differ here.
    server: { ...viteConfig.server, ...serverOptions },
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  // Works from source (server/_core/vite.ts -> ../../dist/public) and from the
  // bundled server (dist/index.js -> ./public). Previously the production
  // branch resolved one level too high, so `pnpm start` could not find assets.
  const candidates = [
    path.resolve(import.meta.dirname, "public"),
    path.resolve(import.meta.dirname, "../..", "dist", "public"),
    path.resolve(process.cwd(), "dist", "public"),
  ];
  const distPath = candidates.find((c) => fs.existsSync(path.join(c, "index.html"))) ?? candidates[1];
  if (!fs.existsSync(path.join(distPath, "index.html"))) {
    console.error(`Could not find the build directory: ${distPath}, make sure to build the client first`);
  }

  app.use(express.static(distPath));

  // the app's not-found page keeps a real 404 status for crawlers
  app.get("/404", (_req, res) => {
    res.status(404).sendFile(path.resolve(distPath, "index.html"));
  });

  // SPA fallback for page routes only. Unknown /api/* paths must stay honest
  // JSON 404s instead of returning index.html with a 200.
  // NOTE: check originalUrl, not req.path — an upstream mount can rewrite
  // req.path to "/" (observed in production: /api/nope arrived as path "/").
  app.use("*", (req, res) => {
    const urlPath = (req.originalUrl || req.path || "").split("?")[0];
    if (urlPath.startsWith("/api/") || urlPath === "/api") {
      res.status(404).json({ error: "Not found." });
      return;
    }
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
