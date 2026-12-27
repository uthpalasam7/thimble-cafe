import express, { type NextFunction, type Request, type Response } from 'express'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { MENU } from './menu.ts'

export type Status = 'new' | 'making' | 'ready' | 'collected'
const NEXT: Record<Status, Status | null> = { new: 'making', making: 'ready', ready: 'collected', collected: null }

const OPENS = 7 * 60          // 7:00
const CLOSES = 18 * 60        // 18:00
const SLOT = 10               // a pickup time every 10 minutes
const LEAD = 10               // the kitchen needs at least 10 minutes
const PER_SLOT = 4            // orders the kitchen can make for one pickup time
const SESSION_HOURS = 12

type Settings = { database: string; staffPassword: string; now?: () => Date; secureCookie?: boolean }

class Problem extends Error {
  status: number
  field?: string
  constructor(status: number, message: string, field?: string) { super(message); this.status = status; this.field = field }
}

const pad = (n: number) => String(n).padStart(2, '0')
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function createApp({ database, staffPassword, now = () => new Date(), secureCookie = false }: Settings) {
  if (!staffPassword || staffPassword.length < 8) throw new Error('Set STAFF_PASSWORD to at least 8 characters before starting.')

  const db = new DatabaseSync(database)
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, request_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL, phone TEXT NOT NULL, pickup TEXT NOT NULL, note TEXT NOT NULL,
      lines TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new', created TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS orders_pickup ON orders (pickup);
    CREATE TABLE IF NOT EXISTS sold_out (item TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);`)

  const salt = randomBytes(16)
  const passwordHash = scryptSync(staffPassword, salt, 32)

  const soldOut = () => new Set(db.prepare('SELECT item FROM sold_out').all().map(r => String(r.item)))

  /** Pickup times that are still open: today's, or tomorrow's once today is over. */
  function slots() {
    const t = now()
    const build = (date: Date, from: number) => {
      const taken = new Map(db.prepare('SELECT pickup, COUNT(*) n FROM orders WHERE pickup LIKE ? GROUP BY pickup').all(day(date) + '%').map(r => [String(r.pickup), Number(r.n)]))
      const out: string[] = []
      for (let m = Math.max(OPENS + SLOT, Math.ceil(from / SLOT) * SLOT); m <= CLOSES; m += SLOT) {
        const at = `${day(date)}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`
        if ((taken.get(at) ?? 0) < PER_SLOT) out.push(at)
      }
      return out
    }
    const today = build(t, t.getHours() * 60 + t.getMinutes() + LEAD)
    if (today.length) return { when: 'today' as const, times: today }
    return { when: 'tomorrow' as const, times: build(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1), 0) }
  }

  /** Check every line against the menu and work out the price here, never from what the browser says. */
  function price(raw: unknown) {
    if (!Array.isArray(raw) || raw.length === 0) throw new Problem(400, 'Add something to your order first.', 'lines')
    if (raw.length > 30) throw new Problem(400, 'That is a big order. Please call the café.', 'lines')
    const gone = soldOut()
    const lines = raw.map(r => {
      const item = MENU.find(m => m.id === r?.item)
      if (!item) throw new Problem(400, 'One item is no longer on the menu.', 'lines')
      if (gone.has(item.id)) throw new Problem(409, `${item.name} has just sold out. Remove it to continue.`, 'lines')
      const qty = r.qty
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Problem(400, `Choose between 1 and 20 of ${item.name}.`, 'lines')
      const chosen = item.options.map(o => {
        const c = o.choices.find(c => c.id === (r.options?.[o.id] ?? o.choices[0].id))
        if (!c) throw new Problem(400, `Choose a valid ${o.name.toLowerCase()} for ${item.name}.`, 'lines')
        return { ...c, standard: c === o.choices[0] }
      })
      const each = item.price + chosen.reduce((s, c) => s + c.add, 0)
      return { item: item.id, name: item.name, qty, each, extras: chosen.filter(c => !c.standard).map(c => c.name) }
    })
    return { lines, total: lines.reduce((s, l) => s + l.each * l.qty, 0) }
  }

  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const orderOut = (r: Record<string, unknown>) => ({ number: Number(r.id) + 100, token: r.token, name: r.name, pickup: r.pickup, note: r.note, lines: JSON.parse(String(r.lines)), total: r.total, status: r.status })

  function limiter(max: number, minutes: number) {
    const hits = new Map<string, number[]>()
    const recent = (ip: string) => (hits.get(ip) ?? []).filter(t => t > Date.now() - minutes * 60_000)
    return { blocked: (ip: string) => recent(ip).length >= max, add: (ip: string) => { hits.set(ip, [...recent(ip), Date.now()]) }, clear: (ip: string) => { hits.delete(ip) } }
  }
  const wrongPasswords = limiter(5, 10)

  const app = express()
  app.disable('x-powered-by')
  app.use((_q, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:" })
    next()
  })
  app.use(express.json({ limit: '20kb' }))

  // ---- customers ----
  app.get('/api/menu', (_q, res) => { const gone = soldOut(); res.json({ items: MENU.map(m => ({ ...m, soldOut: gone.has(m.id) })), pickup: slots() }) })

  app.post('/api/orders', (q, res) => {
    const b = q.body ?? {}
    const key = text(b.key)
    if (!/^[\w-]{16,64}$/.test(key)) throw new Problem(400, 'Please refresh the page and try again.')
    // The same tap sent twice returns the same order, so nobody pays for two.
    const before = db.prepare('SELECT * FROM orders WHERE request_key = ?').get(key)
    if (before) return void res.json(orderOut(before))

    const { lines, total } = price(b.lines)
    const name = text(b.name), phone = text(b.phone), note = text(b.note)
    if (name.length < 2 || name.length > 60) throw new Problem(400, 'Enter your name so we can call it out.', 'name')
    if (!/^\+?[\d\s()-]{7,20}$/.test(phone) || phone.replace(/\D/g, '').length < 7) throw new Problem(400, 'Enter a phone number with at least 7 digits.', 'phone')
    if (note.length > 200) throw new Problem(400, 'Keep the note under 200 letters.', 'note')
    if (!slots().times.includes(b.pickup)) throw new Problem(409, 'That pickup time is full or has passed. Choose another.', 'pickup')

    const row = db.prepare('INSERT INTO orders (token, request_key, name, phone, pickup, note, lines, total, created) VALUES (?,?,?,?,?,?,?,?,?) RETURNING *')
      .get(randomBytes(16).toString('base64url'), key, name, phone, b.pickup, note, JSON.stringify(lines), total, now().toISOString())
    res.status(201).json(orderOut(row!))
  })

  app.get('/api/orders/:token', (q, res) => {
    const row = db.prepare('SELECT * FROM orders WHERE token = ?').get(q.params.token)
    if (!row) throw new Problem(404, "We can't find that order.")
    res.json(orderOut(row))
  })

  // ---- staff ----
  const sessionId = (q: Request) => /(?:^|;\s*)staff=([\w-]+)/.exec(q.headers.cookie ?? '')?.[1] ?? ''
  const staff = (q: Request, _res: Response, next: NextFunction) => {
    if (!db.prepare('SELECT 1 FROM sessions WHERE id = ? AND expires > ?').get(sessionId(q), Date.now())) throw new Problem(401, 'Sign in to see orders.')
    next()
  }

  app.post('/api/staff/sign-in', (q, res) => {
    const ip = q.ip ?? ''
    if (wrongPasswords.blocked(ip)) throw new Problem(429, 'Too many wrong passwords. Wait 10 minutes and try again.')
    if (!timingSafeEqual(scryptSync(String(q.body?.password ?? ''), salt, 32), passwordHash)) { wrongPasswords.add(ip); throw new Problem(401, 'That password is not right.') }
    wrongPasswords.clear(ip)
    const id = randomBytes(24).toString('base64url')
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now())
    db.prepare('INSERT INTO sessions VALUES (?, ?)').run(id, Date.now() + SESSION_HOURS * 3_600_000)
    res.cookie('staff', id, { httpOnly: true, sameSite: 'strict', secure: secureCookie, maxAge: SESSION_HOURS * 3_600_000 }).json({ ok: true })
  })
  app.post('/api/staff/sign-out', (q, res) => { db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId(q)); res.clearCookie('staff').json({ ok: true }) })

  app.get('/api/staff/orders', staff, (_q, res) => {
    const rows = db.prepare("SELECT * FROM orders WHERE status != 'collected' ORDER BY pickup, id").all()
    const done = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(total), 0) t FROM orders WHERE pickup LIKE ?").get(day(now()) + '%')!
    res.json({ orders: rows.map(r => ({ ...orderOut(r), id: r.id, phone: r.phone })), today: { count: done.n, total: done.t } })
  })
  app.post('/api/staff/orders/:id/next', staff, (q, res) => {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(String(q.params.id))
    if (!row) throw new Problem(404, "We can't find that order.")
    // "from" is what the person saw, so two staff tapping together don't skip a step.
    const next = NEXT[row.status as Status]
    if (row.status !== q.body?.from || !next) throw new Problem(409, 'Someone already moved this order.')
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(next, row.id)
    res.json({ status: next })
  })
  app.put('/api/staff/menu/:item', staff, (q, res) => {
    const item = String(q.params.item)
    if (!MENU.some(m => m.id === item)) throw new Problem(404, 'That item is not on the menu.')
    db.prepare(q.body?.soldOut ? 'INSERT OR IGNORE INTO sold_out VALUES (?)' : 'DELETE FROM sold_out WHERE item = ?').run(item)
    res.json({ ok: true })
  })

  app.use('/api', () => { throw new Problem(404, 'Not found.') })

  // ---- the website ----
  const dist = path.resolve(import.meta.dirname, '../dist')
  if (existsSync(dist)) {
    app.use(express.static(dist))
    app.get('/{*page}', (_q, res) => { res.sendFile(path.join(dist, 'index.html')) })
  }

  app.use((e: Error & { status?: number; field?: string }, _q: Request, res: Response, _n: NextFunction) => {
    const known = e instanceof Problem
    const status = known ? e.status : e.status && e.status < 500 ? e.status : 500
    if (status === 500) console.error(e)
    res.status(status).json({ error: known ? e.message : status === 500 ? 'Something went wrong on our side. Please try again.' : 'We could not read that request.', field: known ? e.field : undefined })
  })
  return { app, db }
}
