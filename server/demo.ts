// Demo mode: made-up orders in memory, always 10:20 in the morning. Nothing is kept after you stop it.
import { createApp } from './app.ts'

const morning = new Date(); morning.setHours(10, 20, 0, 0)
const started = Date.now()
const { app, db } = createApp({ database: ':memory:', staffPassword: 'demo-password', now: () => new Date(morning.getTime() + Date.now() - started) })
const port = Number(process.env.PORT ?? 4180)

app.listen(port, async () => {
  const at = (t: string) => { const d = morning; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${t}` }
  const orders: [string, string, string, string, object[]][] = [
    ['Maya Cole', '10:30', 'ready', '', [{ item: 'espresso', qty: 2 }, { item: 'croissant', qty: 1, options: { warm: 'warm' } }]],
    ['Ben Ortiz', '10:30', 'making', '', [{ item: 'cappuccino', qty: 1, options: { milk: 'oat', size: 'large' } }]],
    ['Aisha Khan', '10:40', 'making', 'No chilli please', [{ item: 'avocado-toast', qty: 1 }, { item: 'green-tea', qty: 1 }]],
    ['Tom Becker', '10:50', 'new', '', [{ item: 'iced-latte', qty: 2 }, { item: 'chocolate-cake', qty: 1 }]],
    ['Priya Nair', '11:00', 'new', '', [{ item: 'chai-latte', qty: 1, options: { milk: 'almond' } }]],
    ['Lucas Martin', '11:10', 'new', 'Birthday candle if you have one', [{ item: 'chocolate-cake', qty: 4 }, { item: 'lemon-iced-tea', qty: 4 }]],
  ]
  for (const [i, [name, time, status, note, lines]] of orders.entries()) {
    const r = await fetch(`http://localhost:${port}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: `demo-order-number-${i}`, name, phone: '555 010 0' + (10 + i), pickup: at(time), note, lines }) })
    if (!r.ok) throw new Error(await r.text())
    db.prepare('UPDATE orders SET status = ? WHERE token = ?').run(status, (await r.json()).token)
  }
  console.log(`Demo café at http://localhost:${port}   Staff screen: /staff   Password: demo-password`)
})
