# ShopLedger

ShopLedger is a small, single-shop billing and ledger application for wholesale
and retail operations. It provides a browser-based point-of-sale screen backed
by a Node.js/Express API, with local JSON-file persistence.

## Features

- Product catalog with SKU, category, HSN, price, GST rate, and sellable-stock
  information.
- Point-of-sale order entry with live totals, coupon validation, and cash or
  registered-customer Khata payment.
- Inventory reservation when an order is placed and stock restoration when an
  order is cancelled.
- Order history with date, status, and text filters.
- Printable HTML invoices with item-level GST and discount calculations.
- Customer Khata balances and settlement recording.
- Dashboard summary, recent audit entries, and GST reconciliation report.
- JSON export protected by an `ADMIN_KEY` environment variable.

## Requirements

- Node.js and npm.
- A modern browser for the web interface.

There is no frontend build step or database server. The browser assets are
served directly from `public/`.

## Quick start

From the project directory, install dependencies and create a local datastore
from the empty example:

```powershell
npm install
New-Item -ItemType Directory -Force data | Out-Null
Copy-Item data/db.example.json data/db.json
```

Set a private admin key in the current PowerShell session, then start the app:

```powershell
$env:ADMIN_KEY = "replace-with-a-long-random-value"
npm start
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` before startup
to use a different port:

```powershell
$env:PORT = "3001"
npm start
```

For macOS/Linux, the equivalent commands are:

```sh
npm install
mkdir -p data
cp data/db.example.json data/db.json
ADMIN_KEY="replace-with-a-long-random-value" npm start
```

The admin key is read directly from the process environment; this project does
not load `.env` files. Use a unique random value and do not commit it.

## Tests

Run the test suite with Node's built-in test runner:

```sh
node --test
```

The tests cover inventory availability and cancellation, order date filtering,
Khata settlement validation, invoice totals, and admin-export access control.
The `npm test` script is currently a placeholder; use `node --test`.

## Application layout

| Path | Purpose |
| --- | --- |
| `server.js` | Express app setup, static files, API mounting, and invoice route |
| `routes/` | HTTP endpoints for products, orders, customers, and reports |
| `lib/` | Reusable pricing, GST, inventory, coupon, order, ledger, invoice, and persistence logic |
| `public/` | Browser UI, JavaScript, and stylesheets |
| `config.js` | Port, shop display details, GST slabs, and inventory defaults |
| `data/db.example.json` | Empty starter datastore template |
| `data/db.json` | Local working datastore; ignored by Git |
| `test/` | Node.js built-in test files |
| `docs/architecture.svg` | High-level architecture diagram |

## Data and business behavior

The application reads and writes `data/db.json`. The tracked
`data/db.example.json` contains an empty starter structure for products,
customers, orders, settlements, audit entries, and ID counters. Copy it once
before the first use. Back up `data/db.json` before making manual changes or
replacing it.

Order creation checks available stock, validates any coupon, calculates
discount and GST totals, records the order, updates inventory, and appends an
audit entry. Khata orders require a registered customer. Settlements update
that customer's ledger balance. Cancelling an order records the cancellation
and restores the reserved stock.

GST rates are resolved from configured HSN prefixes in `config.js`; unmatched
products use the configured fallback rate. Update these values to match the
shop's applicable tax setup.

The JSON datastore is intended for a local, single-process deployment. It is
not a multi-user database, and concurrent server instances are not supported.
Keep backups outside the repository. The real `data/db.json`, `node_modules/`,
and `.env` files are excluded from Git.

## API reference

All JSON API routes are under `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/products` | List products; supports `category` and `search` filters |
| `GET` | `/api/coupons` | List active coupons |
| `GET` | `/api/customers` | List customer accounts and recent settlements |
| `POST` | `/api/customers/:id/settle` | Record a Khata payment settlement |
| `GET` | `/api/orders` | List orders; supports `status`, `search`, `from`, and `to` filters |
| `GET` | `/api/orders/:id` | Read one order |
| `POST` | `/api/orders` | Create an order from product IDs and quantities |
| `POST` | `/api/orders/:id/cancel` | Cancel an order and restore its stock |
| `POST` | `/api/pricing/preview` | Calculate cart totals and coupon validity without creating an order |
| `GET` | `/api/reports/dashboard` | Read dashboard summary and recent audit entries |
| `GET` | `/api/reports/gst-reconciliation` | Read GST reconciliation rows |
| `GET` | `/api/admin/export?key=...` | Export the datastore; requires the configured `ADMIN_KEY` |
| `GET` | `/orders/:id/invoice` | Render a printable HTML invoice |

Example order request:

```json
{
  "items": [
    { "id": 1, "qty": 2 }
  ],
  "paymentMode": "cash",
  "coupon": ""
}
```

For a Khata order, pass `paymentMode: "khata"` and a registered `customerId`.
Settlement requests accept `amount`, optional `mode`, and optional `note`.
Validation errors generally return `400`; stock or credit-limit conflicts
return `409`; a missing order returns `404`.

## Security notes

- Only `/api/admin/export` checks `ADMIN_KEY`. The other API routes do not
  provide authentication; do not expose this app directly to an untrusted
  network.
- The export key is accepted as a query parameter, so use the endpoint only in
  a trusted environment and avoid sharing URLs containing the key.
- Never commit real customer, order, or settlement data, credentials, or
  `.env` files.
- This project is a local shop application, not a hardened public-facing
  service.
