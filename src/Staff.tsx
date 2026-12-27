import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, clock, money, type Item, type Menu, type Order, type Status } from './api.ts'
import { Art } from './Art.tsx'

type StaffOrder = Order & { id: number; phone: string }
type Board = { orders: StaffOrder[]; today: { count: number; total: number } }
const COLUMNS: [Status, string, string, string][] = [
  ['new', 'New', 'Start making', 'No new orders.'],
  ['making', 'Making', 'Mark ready', 'Nothing on the go.'],
  ['ready', 'Ready', 'Collected', 'Nothing waiting.'],
]

export function Staff() {
  const [board, setBoard] = useState<Board | null>(null)
  const [signedOut, setSignedOut] = useState(false)
  const [tab, setTab] = useState<'orders' | 'menu'>('orders')
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try { setBoard(await api<Board>('/staff/orders')); setItems((await api<Menu>('/menu')).items); setSignedOut(false); setError('') }
    catch (e) { if ((e as ApiError).status === 401) { setSignedOut(true); setBoard(null) } else setError((e as ApiError).message) }
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (signedOut) return; const t = setInterval(load, 4000); return () => clearInterval(t) }, [load, signedOut])

  const act = async (path: string, method: string, body: object) => { let m = ''; try { await api(path, method, body) } catch (e) { m = (e as Error).message } await load(); if (m) setError(m) }

  if (signedOut) return <SignIn onDone={load} />
  if (!board) return <main className="message"><p>{error || 'Loading orders'}</p></main>
  return (
    <div className="staff">
      <header>
        <h1>{tab === 'orders' ? 'Orders' : 'Menu'}</h1>
        <nav><button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>Orders</button><button aria-pressed={tab === 'menu'} onClick={() => setTab('menu')}>Menu</button></nav>
        <p>{board.today.count} orders today, {money(board.today.total)}</p>
        <button className="quiet" onClick={() => act('/staff/sign-out', 'POST', {})}>Sign out</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {tab === 'orders' ? (
        <main className="board">{COLUMNS.map(([status, name, button, none]) => {
          const list = board.orders.filter(o => o.status === status)
          return (
            <section key={status} className={status}><h2>{name} <span>{list.length}</span></h2>
              {list.length === 0 && <p className="none">{none}</p>}
              {list.map(o => (
                <article key={o.id}>
                  <div className="when"><strong>{clock(o.pickup)}</strong><span>Order {o.number}</span></div>
                  <ul>{o.lines.map((l, i) => <li key={i}><b>{l.qty}</b><span>{l.name}{l.extras.length > 0 && <small>{l.extras.join(', ')}</small>}</span></li>)}</ul>
                  {o.note && <p className="note">{o.note}</p>}
                  <div className="who"><span>{o.name}<small>{o.phone}</small></span><b>{money(o.total)}</b></div>
                  <button onClick={() => act(`/staff/orders/${o.id}/next`, 'POST', { from: o.status })}>{button}</button>
                </article>))}
            </section>)
        })}</main>
      ) : (
        <main className="stock"><p>Turn an item off when it runs out. Customers see it straight away.</p>
          <ul>{items.map(i => <li key={i.id} className={i.soldOut ? 'off' : ''}><Art id={i.id} /><span><strong>{i.name}</strong><small>{money(i.price)}</small></span>
            <button role="switch" aria-checked={!i.soldOut} aria-label={i.name + ' available'} onClick={() => act('/staff/menu/' + i.id, 'PUT', { soldOut: !i.soldOut })}>{i.soldOut ? 'Sold out' : 'Available'}</button></li>)}</ul></main>
      )}
    </div>
  )
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const go = async (e: FormEvent) => { e.preventDefault(); try { await api('/staff/sign-in', 'POST', { password }); onDone() } catch (x) { setError((x as Error).message) } }
  return (
    <main className="message"><form onSubmit={go} className="sign"><h1>Staff sign-in</h1>
      <label htmlFor="pw">Password</label><input id="pw" type="password" autoComplete="current-password" autoFocus value={password} onChange={e => setPassword(e.target.value)} aria-invalid={!!error} />
      {error && <p className="error" role="alert">{error}</p>}<button className="main">Sign in</button></form></main>
  )
}
