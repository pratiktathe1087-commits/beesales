/**
 * Vercel serverless entrypoint for BeeSales.
 *
 * vercel.json rewrites every /api/* request to this function, which reuses
 * the exact same Express app as local dev / `pnpm start` (see
 * server/_core/index.ts -> createApp). Static client files are served by
 * Vercel directly from dist/public.
 *
 * Required environment variables on Vercel (Project Settings -> Environment
 * Variables — never commit secrets):
 *   DATABASE_URL                  MySQL primary store (optional if Supabase is used)
 *   SUPABASE_URL                  e.g. https://fxdpsthmtouealgsjcbz.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY     server-only; bypasses RLS (table policy is service_role-only)
 *   MANUS_PROJECT_ID, MANUS_JWT_SECRET, MANUS_OAUTH_PORTAL_URL, MANUS_OAUTH_API_URL
 */
import type { Request, Response } from "express";
import { createApp } from "../server/_core/index";

let cachedApp: Awaited<ReturnType<typeof createApp>>["app"] | null = null;

export default async function handler(req: Request, res: Response) {
  if (!cachedApp) {
    const { app } = await createApp();
    cachedApp = app;
  }
  return cachedApp(req, res);
}
