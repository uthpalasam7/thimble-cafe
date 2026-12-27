# Thimble Café: order ahead (demo project)

![The app on its devices](docs/cover.jpg)

Customers order from the menu and choose a pickup time. Staff see each order and move it from New to Making to Ready.
Thimble Café is made up.

## Try it (needs Node 22.18 or newer)

    npm install
    npm run demo

- Customer page: http://localhost:4180
- Staff screen: http://localhost:4180/staff (demo password: `demo-password`)

Demo mode uses made-up orders and forgets them when you stop it.

## Run it for real

Copy `.env.example` to `.env`, set `STAFF_PASSWORD`, then `npm run build` and `npm start`. Orders are kept in `cafe.db`.

## Tests

    npm test

## Before and after

`first-version/` is the first AI draft, untouched, with the prompt used. What testing it showed, and what changed:

| First version | Finished app |
|---|---|
| Accepted an empty order | Refused, with a clear message |
| Orders were not saved anywhere | Saved in a database |
| Accepted "abc" as a phone and 3:00 am pickup | Checked on the server |
| Items could not be removed | Change or remove any item |
| Cart was lost on refresh | Kept |
| Cart button did nothing | Opens the order on phones |
| No staff screen | Password-protected staff screen |
| Too wide for a phone | Fits a 390 px phone screen |

## Built with

React, TypeScript, Vite, Node.js, Express, SQLite.
Not included: online payment (customers pay at the counter) and text messages.
