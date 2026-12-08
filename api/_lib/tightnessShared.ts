const UPSTREAM_TIMEOUT_MS = 5_000

export class TightnessUpstreamError extends Error {}

export async function fetchTightnessResponse(label: string, url: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) })
  } catch {
    throw new TightnessUpstreamError(`${label} request failed or timed out`)
  }

  if (!response.ok) {
    throw new TightnessUpstreamError(`${label} request failed (HTTP ${response.status})`)
  }
  return response
}

export async function readTightnessJson<T>(label: string, response: Response): Promise<T> {
  try {
    return await response.json() as T
  } catch {
    throw new TightnessUpstreamError(`${label} response could not be read as JSON`)
  }
}

export function isRecentTightnessTimestamp(timestamp: string, windowMs: number) {
  const age = Date.now() - Date.parse(timestamp)
  return age >= 0 && age <= windowMs
}
