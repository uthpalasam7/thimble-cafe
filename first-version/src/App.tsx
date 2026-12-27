import { useState } from 'react'

const menu = [
  { id: 1, category: 'Coffee', name: 'Espresso', price: 2.5, emoji: '☕', desc: 'Rich and bold single shot' },
  { id: 2, category: 'Coffee', name: 'Cappuccino', price: 3.8, emoji: '☕', desc: 'Espresso with steamed milk foam' },
  { id: 3, category: 'Coffee', name: 'Iced Latte', price: 4.2, emoji: '🥤', desc: 'Chilled espresso with milk' },
  { id: 4, category: 'Tea', name: 'Green Tea', price: 2.8, emoji: '🍵', desc: 'Light and refreshing' },
  { id: 5, category: 'Tea', name: 'Chai Latte', price: 3.9, emoji: '🍵', desc: 'Spiced tea with steamed milk' },
  { id: 6, category: 'Tea', name: 'Lemon Iced Tea', price: 3.2, emoji: '🧋', desc: 'Cold brewed with fresh lemon' },
  { id: 7, category: 'Food', name: 'Croissant', price: 3.1, emoji: '🥐', desc: 'Buttery and flaky' },
  { id: 8, category: 'Food', name: 'Avocado Toast', price: 6.5, emoji: '🥑', desc: 'Sourdough with avocado and chili' },
  { id: 9, category: 'Food', name: 'Chocolate Cake', price: 4.6, emoji: '🍰', desc: 'Dark chocolate layer cake' },
]

type Item = (typeof menu)[number]

export default function App() {
  const [cart, setCart] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [time, setTime] = useState('')
  const [done, setDone] = useState(false)

  const total = cart.reduce((sum, item) => sum + item.price, 0)

  const placeOrder = () => {
    console.log('Order placed', { name, phone, time, cart, total })
    setDone(true)
    setCart([])
  }

  if (done) {
    return (
      <div className="success">
        <div style={{ fontSize: 64 }}>🎉</div>
        <h2>Thank you, {name}!</h2>
        <p>Your order will be ready at {time}.</p>
        <button className="btn" style={{ marginTop: 20 }} onClick={() => setDone(false)}>Order again</button>
      </div>
    )
  }

  return (
    <>
      <div className="header">
        <div>
          <h1>☕ Thimble Cafe</h1>
          <p>Order ahead and skip the line</p>
        </div>
        <button className="cart-btn">Cart ({cart.length})</button>
      </div>
      <div className="layout">
        <div>
          {['Coffee', 'Tea', 'Food'].map(category => (
            <div className="section" key={category}>
              <h2>{category}</h2>
              <div className="grid">
                {menu.filter(m => m.category === category).map(item => (
                  <div className="card" key={item.id}>
                    <div className="emoji">{item.emoji}</div>
                    <h3>{item.name}</h3>
                    <p>{item.desc}</p>
                    <div className="row">
                      <strong>${item.price}</strong>
                      <button className="btn" onClick={() => setCart([...cart, item])}>Add to Cart</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="cart">
          <h2>Your Cart</h2>
          {cart.length === 0 && <p>Your cart is empty</p>}
          {cart.map((item, i) => (
            <div className="line" key={i}>
              <span>{item.name}</span>
              <span>${item.price}</span>
            </div>
          ))}
          <div className="total"><span>Total</span><span>${total}</span></div>
          <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
          <input placeholder="Phone" value={phone} onChange={e => setPhone(e.target.value)} />
          <input type="time" value={time} onChange={e => setTime(e.target.value)} />
          <button className="btn" style={{ width: '100%' }} onClick={placeOrder}>Place Order</button>
        </div>
      </div>
    </>
  )
}
