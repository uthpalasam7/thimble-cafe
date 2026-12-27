import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/gabarito'
import '@fontsource-variable/instrument-sans'
import './style.css'
import { Shop } from './Shop.tsx'
import { Track } from './Track.tsx'
import { Staff } from './Staff.tsx'

const [, page, id] = location.pathname.split('/')
createRoot(document.getElementById('root')!).render(
  <StrictMode>{page === 'staff' ? <Staff /> : page === 'order' && id ? <Track token={id} /> : <Shop />}</StrictMode>,
)
