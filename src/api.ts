export type Choice = { id: string; name: string; add: number }
export type Option = { id: string; name: string; choices: Choice[] }
export type Item = { id: string; category: string; name: string; about: string; price: number; options: Option[]; soldOut: boolean }
export type Status = 'new' | 'making' | 'ready' | 'collected'
export type Line = { item: string; name: string; qty: number; each: number; extras: string[] }
export type Order = { number: number; token: string; name: string; pickup: string; note: string; lines: Line[]; total: number; status: Status }
export type Menu = { items: Item[]; pickup: { when: 'today' | 'tomorrow'; times: string[] } }

export class ApiError extends Error {
  status: number
  field?: string
  constructor(status: number, message: string, field?: string) { super(message); this.status = status; this.field = field }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch('/api' + path, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined })
  } catch { throw new ApiError(0, "Can't reach the café. Check your connection and try again.") }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(r.status, data.error ?? 'Something went wrong. Please try again.', data.field)
  return data
}

export const money = (cents: number) => '$' + (cents / 100).toFixed(2)
export const clock = (iso: string) => { const [h, m] = iso.slice(11).split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }
