import { useEffect, useState } from 'react'
import { api, ApiError, clock, money, type Order } from './api.ts'
import { Art } from './Art.tsx'

const SAY = {
  new: ["We've got your order", 'The kitchen will start on it soon.'],
  making: ["We're making it now", 'It will be on the counter at your pickup time.'],
  ready: ["It's ready", "Come to the counter and say your order number."],
  collected: ['Enjoy', 'Thanks for ordering ahead. See you next time.'],
} as const
const STEPS = [['new', 'Received'], ['making', 'Making'], ['ready', 'Ready']] as const

export function Track({ token }: { token: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const get = () => api<Order>('/orders/' + encodeURIComponent(token)).then(o => { setOrder(o); setError('') }, (e: ApiError) => setError(e.message))
    get(); const t = setInterval(get, 4000); return () => clearInterval(t)
  }, [token])
  if (!order) return <main className="message"><h1>{error || 'Finding your order'}</h1>{error && <a className="main" href="/">Back to the menu</a>}</main>
  const at = order.status === 'collected' ? 3 : STEPS.findIndex(s => s[0] === order.status)
  return (
    <div className={'track ' + order.status}>
      <header className="top"><a className="brand" href="/">Thimble Café</a><p className="next">Pickup <strong>{clock(order.pickup)}</strong></p></header>
      <main>
        <div className="tray">{order.lines.slice(0, 4).map((l, i) => <Art key={i} id={l.item} />)}</div>
        <section>
          <p className="num">Order {order.number} for {order.name}</p>
          <h1 aria-live="polite">{SAY[order.status][0]}</h1><p>{SAY[order.status][1]}</p>
          <ol className="steps">{STEPS.map(([k, n], i) => <li key={k} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{n}</li>)}</ol>
          <ul className="receipt">{order.lines.map((l, i) => <li key={i}><span>{l.qty} × {l.name}{l.extras.length > 0 && <small>{l.extras.join(', ')}</small>}</span><span>{money(l.each * l.qty)}</span></li>)}
            <li className="tot"><span>Pay at the counter</span><span>{money(order.total)}</span></li></ul>
          {error && <p className="error">{error}</p>}
          <a className="quiet" href="/">Order something else</a>
        </section>
      </main>
    </div>
  )
}
