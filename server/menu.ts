// The menu lives on the server, so prices can't be changed from the browser. Prices are in cents.
export type Choice = { id: string; name: string; add: number }
export type Option = { id: string; name: string; choices: Choice[] }
export type MenuItem = { id: string; category: 'Coffee' | 'Tea' | 'Food'; name: string; about: string; price: number; options: Option[] }

const size: Option = { id: 'size', name: 'Size', choices: [{ id: 'regular', name: 'Regular', add: 0 }, { id: 'large', name: 'Large', add: 80 }] }
const milk: Option = { id: 'milk', name: 'Milk', choices: [{ id: 'whole', name: 'Whole milk', add: 0 }, { id: 'oat', name: 'Oat milk', add: 60 }, { id: 'almond', name: 'Almond milk', add: 60 }] }
const warm: Option = { id: 'warm', name: 'Served', choices: [{ id: 'cold', name: 'As it is', add: 0 }, { id: 'warm', name: 'Warmed up', add: 0 }] }

export const MENU: MenuItem[] = [
  { id: 'espresso', category: 'Coffee', name: 'Espresso', about: 'One short, strong shot', price: 250, options: [] },
  { id: 'cappuccino', category: 'Coffee', name: 'Cappuccino', about: 'Espresso under thick milk foam', price: 380, options: [size, milk] },
  { id: 'iced-latte', category: 'Coffee', name: 'Iced latte', about: 'Cold milk, espresso, plenty of ice', price: 420, options: [size, milk] },
  { id: 'green-tea', category: 'Tea', name: 'Green tea', about: 'Loose leaf, light and grassy', price: 280, options: [size] },
  { id: 'chai-latte', category: 'Tea', name: 'Chai latte', about: 'Black tea, cardamom and warm milk', price: 390, options: [size, milk] },
  { id: 'lemon-iced-tea', category: 'Tea', name: 'Lemon iced tea', about: 'Cold brewed with fresh lemon', price: 320, options: [size] },
  { id: 'croissant', category: 'Food', name: 'Croissant', about: 'All butter, baked this morning', price: 310, options: [warm] },
  { id: 'avocado-toast', category: 'Food', name: 'Avocado toast', about: 'Sourdough, lemon and chilli', price: 650, options: [] },
  { id: 'chocolate-cake', category: 'Food', name: 'Chocolate cake', about: 'Dark chocolate, three layers', price: 460, options: [] },
]
