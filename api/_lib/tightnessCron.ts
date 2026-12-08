import type { VercelRequest, VercelResponse } from "@vercel/node"
import { TightnessUpstreamError } from "./tightnessShared.js"

type CronResult =
  | { ok: false; configured: false; setup: string }
  | { ok: true; skipped?: boolean }

export function createTightnessCronHandler(meter: "phil" | "dylan", recordSample: () => Promise<CronResult>) {
  return async (req: VercelRequest, res: VercelResponse) => {
    res.setHeader("Cache-Control", "no-store")
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET")
      return res.status(405).json({ ok: false, error: "Method not allowed" })
    }

    const secret = process.env.CRON_SECRET
    if (!secret?.trim()) {
      console.error(`[tightness:${meter}] Missing CRON_SECRET`)
      return res.status(503).json({ ok: false, error: "Cron is not configured" })
    }
    if (req.headers.authorization !== `Bearer ${secret}`) {
      return res.status(401).json({ ok: false, error: "Unauthorized" })
    }

    try {
      const result = await recordSample()
      if (!result.ok) {
        console.error(`[tightness:${meter}] ${result.setup}`)
        return res.status(503).json(result)
      }

      console.info(`[tightness:${meter}] ${result.skipped ? "Recent page sample; skipped" : "Sample stored"}`)
      return res.status(200).json(result)
    } catch (error) {
      const upstreamError = error instanceof TightnessUpstreamError
      const reason = upstreamError ? error.message : "Unexpected error"
      console.error(`[tightness:${meter}] Sample failed: ${reason}`)
      return res.status(upstreamError ? 502 : 500).json({ ok: false, error: "Could not store tightness sample" })
    }
  }
}
