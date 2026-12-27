import { createApp } from './app.ts'

const { app } = createApp({
  database: process.env.DATABASE ?? 'cafe.db',
  staffPassword: process.env.STAFF_PASSWORD ?? '',
  secureCookie: process.env.NODE_ENV === 'production',
})
const port = Number(process.env.PORT ?? 4180)
app.listen(port, () => console.log(`Thimble Café is open at http://localhost:${port}`))
