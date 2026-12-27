import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { createApp } from './app.ts'

let clock = new Date(2026, 11, 28, 10, 20)
const { app, db } = createApp({ database: ':memory:', staffPassword: 'test-password', now: () => clock })
let base = '', server: ReturnType<typeof app.listen>
before(async () => { server = app.listen(0); await new Promise(r => server.once('listening', r)); base = `http://localhost:${(server.address() as AddressInfo).port}` })
after(() => { server.close() })

let n = 0
const call = async (method: string, path: string, body?: unknown, cookie = '') => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: r.status, body: await r.json() as any, cookie: r.headers.get('set-cookie') ?? '' }
}
const order = (over: object = {}) => ({ key: `test-key-number-${++n}-xx`, name: 'Olivia', phone: '555 010 099', pickup: '2026-12-28T10:40', lines: [{ item: 'espresso', qty: 1 }], ...over })
const signIn = async () => (await call('POST', '/api/staff/sign-in', { password: 'test-password' })).cookie.split(';')[0]

test('an order is saved and can be opened again', async () => {
  const r = await call('POST', '/api/orders', order()); assert.equal(r.status, 201)
  const again = await call('GET', '/api/orders/' + r.body.token)
  assert.equal(again.body.name, 'Olivia'); assert.equal(again.body.status, 'new'); assert.equal(again.body.phone, undefined)
})
test('the server works out the price, not the browser', async () => {
  const r = await call('POST', '/api/orders', order({ total: 1, lines: [{ item: 'cappuccino', qty: 2, price: 1, each: 1, options: { size: 'large', milk: 'oat' } }] }))
  assert.equal(r.body.total, 2 * (380 + 80 + 60))
})
test('empty orders, bad names, bad phones and silly amounts are refused', async () => {
  for (const [bad, field] of [[{ lines: [] }, 'lines'], [{ name: ' ' }, 'name'], [{ phone: 'abc' }, 'phone'], [{ lines: [{ item: 'espresso', qty: -3 }] }, 'lines'], [{ lines: [{ item: 'espresso', qty: 1.5 }] }, 'lines'], [{ lines: [{ item: 'gold', qty: 1 }] }, 'lines'], [{ lines: [{ item: 'cappuccino', qty: 1, options: { milk: 'x' } }] }, 'lines']] as const) {
    const r = await call('POST', '/api/orders', order(bad)); assert.equal(r.status, 400); assert.equal(r.body.field, field)
  }
})
test('pickup must be in opening hours and not in the past', async () => {
  for (const pickup of ['2026-12-28T03:00', '2026-12-28T10:20', '2026-12-28T18:10', 'soon', undefined]) assert.equal((await call('POST', '/api/orders', order({ pickup }))).status, 409)
})
test('tapping twice makes one order', async () => {
  const o = order(); const [a, b] = await Promise.all([call('POST', '/api/orders', o), call('POST', '/api/orders', o)])
  assert.equal(a.body.number, b.body.number)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM orders WHERE request_key = ?').get(o.key)!.n, 1)
})
test('a pickup time takes only 4 orders, even when 10 arrive together', async () => {
  const rs = await Promise.all(Array.from({ length: 10 }, () => call('POST', '/api/orders', order({ pickup: '2026-12-28T12:00' }))))
  assert.equal(rs.filter(r => r.status === 201).length, 4)
  assert.ok(!(await call('GET', '/api/menu')).body.pickup.times.includes('2026-12-28T12:00'))
})
test('after closing, tomorrow is offered', async () => {
  clock = new Date(2026, 11, 28, 19, 0); const p = (await call('GET', '/api/menu')).body.pickup; clock = new Date(2026, 11, 28, 10, 20)
  assert.equal(p.when, 'tomorrow'); assert.equal(p.times[0], '2026-12-29T07:10')
})
test('staff pages need the password', async () => {
  for (const [m, p] of [['GET', '/api/staff/orders'], ['POST', '/api/staff/orders/1/next'], ['PUT', '/api/staff/menu/espresso']]) assert.equal((await call(m, p, m === 'GET' ? undefined : {})).status, 401)
})
test('staff move an order step by step, and two taps do not skip a step', async () => {
  const c = await signIn(); const id = (await call('GET', '/api/staff/orders', undefined, c)).body.orders[0].id
  const rs = await Promise.all([1, 2].map(() => call('POST', `/api/staff/orders/${id}/next`, { from: 'new' }, c)))
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 409])
})
test('sold out items cannot be ordered', async () => {
  const c = await signIn(); await call('PUT', '/api/staff/menu/croissant', { soldOut: true }, c)
  assert.equal((await call('POST', '/api/orders', order({ lines: [{ item: 'croissant', qty: 1 }] }))).status, 409)
  await call('PUT', '/api/staff/menu/croissant', { soldOut: false }, c)
  assert.equal((await call('POST', '/api/orders', order({ pickup: '2026-12-28T13:00', lines: [{ item: 'croissant', qty: 1 }] }))).status, 201)
})
test('signing out ends the session', async () => {
  const c = await signIn(); await call('POST', '/api/staff/sign-out', {}, c); assert.equal((await call('GET', '/api/staff/orders', undefined, c)).status, 401)
})
test('five wrong passwords lock the sign-in', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/staff/sign-in', { password: 'nope' })).status, 401)
  assert.equal((await call('POST', '/api/staff/sign-in', { password: 'test-password' })).status, 429)
})
test('the app refuses to start without a staff password', () => { assert.throws(() => createApp({ database: ':memory:', staffPassword: '' })) })
