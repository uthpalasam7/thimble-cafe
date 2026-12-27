import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { api, ApiError, clock, money, type Item, type Menu, type Order } from './api.ts'
import { Art } from './Art.tsx'

type InCart = { item: string; qty: number; options: Record<string, string> }
const same = (a: InCart, b: InCart) => a.item === b.item && JSON.stringify(a.options) === JSON.stringify(b.options)

function savedCart(): InCart[] {
  try { const c = JSON.parse(localStorage.getItem('cart') ?? '[]'); return Array.isArray(c) ? c : [] } catch { return [] }
}

export function Shop() {
  const [menu, setMenu] = useState<Menu | null>(null)
  const [failed, setFailed] = useState('')
  const [cart, setCart] = useState<InCart[]>(savedCart)
  const [picking, setPicking] = useState<Item | null>(null)
  const [open, setOpen] = useState(false)          // the order sheet on phones
  const load = () => api<Menu>('/menu').then(m => { setMenu(m); setFailed('') }, e => setFailed(e.message))
  useEffect(() => { load() }, [])
  useEffect(() => { try { localStorage.setItem('cart', JSON.stringify(cart)) } catch { /* private mode */ } }, [cart])

  const lines = useMemo(() => cart.flatMap(c => {
    const item = menu?.items.find(i => i.id === c.item)
    if (!item) return []
    const chosen = item.options.map(o => o.choices.find(x => x.id === c.options[o.id]) ?? o.choices[0])
    return [{ ...c, info: item, extras: chosen.filter((x, i) => x !== item.options[i].choices[0]).map(x => x.name), each: item.price + chosen.reduce((s, x) => s + x.add, 0) }]
  }), [cart, menu])
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.qty * l.each, 0)

  const add = (n: InCart) => setCart(c => c.some(x => same(x, n)) ? c.map(x => same(x, n) ? { ...x, qty: Math.min(20, x.qty + n.qty) } : x) : [...c, n])
  const change = (n: InCart, by: number) => setCart(c => c.flatMap(x => !same(x, n) ? [x] : x.qty + by < 1 ? [] : [{ ...x, qty: Math.min(20, x.qty + by) }]))

  if (failed) return <main className="message"><h1>We can't show the menu</h1><p>{failed}</p><button className="main" onClick={load}>Try again</button></main>
  if (!menu) return <main className="message" aria-busy="true"><p>Loading the menu</p></main>
  const first = menu.pickup.times[0]

  return (
    <div className="shop">
      <header className="top">
        <a className="brand" href="/">Thimble Café</a>
        <p className="next">{first ? <>Next pickup <strong>{menu.pickup.when === 'tomorrow' && 'tomorrow, '}{clock(first)}</strong></> : 'No pickup times left'}</p>
      </header>

      <main>
        <section className="hello">
          <h1>Order now, skip the queue.</h1>
          <p>Pick what you like and choose a time. We'll have it waiting on the counter.</p>
        </section>
        <nav className="jump" aria-label="Menu">{['Coffee', 'Tea', 'Food'].map(c => <a key={c} href={'#' + c}>{c}</a>)}</nav>
        {['Coffee', 'Tea', 'Food'].map(c => (
          <section key={c} id={c} className={'group ' + c.toLowerCase()}>
            <h2>{c}</h2>
            <ul>{menu.items.filter(i => i.category === c).map(i => (
              <li key={i.id}>
                <button className="item" disabled={i.soldOut} onClick={() => setPicking(i)}>
                  <span className="table"><Art id={i.id} />{i.soldOut && <em>Sold out today</em>}</span>
                  <span className="name">{i.name}</span><span className="price">{money(i.price)}</span>
                  <span className="about">{i.about}</span>
                </button>
              </li>))}</ul>
          </section>))}
        <footer>Demo project. Thimble Café is made up, so no real coffee will be waiting.</footer>
      </main>

      <aside className={'order' + (open ? ' open' : '')} aria-label="Your order">
        <div className="sheet">
          <div className="sheet-head"><h2>Your order</h2><button className="close" onClick={() => setOpen(false)}>Back to menu</button></div>
          {lines.length === 0
            ? <div className="empty"><Art id="espresso" /><p>Nothing here yet. Choose something from the menu.</p></div>
            : <>
              <ul className="lines">{lines.map(l => (
                <li key={l.item + JSON.stringify(l.options)}>
                  <span className="thumb"><Art id={l.item} /></span>
                  <div><strong>{l.info.name}</strong>{l.extras.length > 0 && <small>{l.extras.join(', ')}</small>}{l.info.soldOut && <small className="bad">Sold out. Please remove it.</small>}
                    <span className="qty"><button aria-label={`One less ${l.info.name}`} onClick={() => change(l, -1)}>−</button><b>{l.qty}</b><button aria-label={`One more ${l.info.name}`} onClick={() => change(l, 1)}>+</button></span></div>
                  <span className="sum">{money(l.each * l.qty)}</span>
                </li>))}</ul>
              <Checkout menu={menu} total={total} cart={cart} reload={load} />
            </>}
        </div>
      </aside>

      {count > 0 && !open && <button className="bar" onClick={() => setOpen(true)}><span>View order ({count})</span><span>{money(total)}</span></button>}
      {picking && <Pick item={picking} onClose={() => setPicking(null)} onAdd={n => { add(n); setPicking(null) }} />}
    </div>
  )
}

function Pick({ item, onClose, onAdd }: { item: Item; onClose: () => void; onAdd: (n: InCart) => void }) {
  const [options, setOptions] = useState(() => Object.fromEntries(item.options.map(o => [o.id, o.choices[0].id])))
  const [qty, setQty] = useState(1)
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal() }, [])
  const each = item.price + item.options.reduce((s, o) => s + o.choices.find(c => c.id === options[o.id])!.add, 0)
  return (
    <dialog ref={box} className={'pick ' + item.category.toLowerCase()} aria-labelledby="pick-name" onClose={onClose} onClick={e => { if (e.target === box.current) box.current!.close() }}>
      <div className="pick-in">
        <span className="table"><Art id={item.id} /></span>
        <div className="pick-body">
          <h2 id="pick-name">{item.name}</h2><p>{item.about}</p>
          {item.options.map(o => (
            <fieldset key={o.id}><legend>{o.name}</legend>
              {o.choices.map(c => <label key={c.id}><input type="radio" name={o.id} checked={options[o.id] === c.id} onChange={() => setOptions({ ...options, [o.id]: c.id })} /><span>{c.name}{c.add > 0 && <small>+{money(c.add)}</small>}</span></label>)}
            </fieldset>))}
          <div className="pick-end">
            <span className="qty big"><button aria-label="One less" disabled={qty === 1} onClick={() => setQty(qty - 1)}>−</button><b>{qty}</b><button aria-label="One more" disabled={qty === 20} onClick={() => setQty(qty + 1)}>+</button></span>
            <button className="main" onClick={() => onAdd({ item: item.id, qty, options })}>Add to order<span>{money(each * qty)}</span></button>
          </div>
          <button className="quiet" onClick={() => box.current!.close()}>Cancel</button>
        </div>
      </div>
    </dialog>
  )
}

function Checkout({ menu, total, cart, reload }: { menu: Menu; total: number; cart: InCart[]; reload: () => Promise<void> }) {
  const times = menu.pickup.times
  const [pickup, setPickup] = useState(times[0] ?? '')
  const [f, setF] = useState({ name: '', phone: '', note: '' })
  const [error, setError] = useState<{ text: string; field?: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const key = useRef(crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16)).join('-'))
  const chosen = times.includes(pickup) ? pickup : times[0] ?? ''
  const bad = (n: string) => error?.field === n ? { 'aria-invalid': true, 'aria-describedby': 'order-error' } : {}

  const edit = (n: keyof typeof f, v: string) => { setF({ ...f, [n]: v }); if (error?.field === n) setError(null) }
  async function send(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null)
    try {
      const o = await api<Order>('/orders', 'POST', { key: key.current, ...f, pickup: chosen, lines: cart })
      try { localStorage.removeItem('cart') } catch { /* private mode */ }
      location.assign('/order/' + o.token)
    } catch (x) {
      const a = x as ApiError
      setError({ text: a.message, field: a.field }); setBusy(false)
      if (a.status === 409) await reload()
      if (a.field) document.getElementById(a.field)?.focus()
    }
  }
  return (
    <form onSubmit={send} noValidate>
      <label htmlFor="pickup">Pickup {menu.pickup.when}</label>
      <select id="pickup" value={chosen} onChange={e => setPickup(e.target.value)} {...bad('pickup')}>{times.map(t => <option key={t} value={t}>{clock(t)}</option>)}</select>
      <label htmlFor="name">Name</label>
      <input id="name" autoComplete="name" value={f.name} onChange={e => edit('name', e.target.value)} {...bad('name')} />
      <label htmlFor="phone">Phone</label>
      <input id="phone" type="tel" autoComplete="tel" value={f.phone} onChange={e => edit('phone', e.target.value)} {...bad('phone')} />
      <label htmlFor="note">Note for the kitchen <small>(optional)</small></label>
      <input id="note" maxLength={200} value={f.note} onChange={e => edit('note', e.target.value)} {...bad('note')} />
      {error && <p id="order-error" className="error" role="alert">{error.text}</p>}
      <button className="main" disabled={busy || !chosen}>{busy ? 'Sending' : 'Place order'}<span>{money(total)}</span></button>
      <p className="pay">Pay at the counter when you collect.</p>
    </form>
  )
}
