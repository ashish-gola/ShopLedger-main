# Repository Guidelines

## Project Structure & Module Organization

This is a small CommonJS Node/Express application. `server.js` wires the app and serves `public/` (HTML, browser JavaScript, and CSS). `routes/` contains the API routers; `lib/` holds pricing, tax, inventory, orders, Khata ledger, invoice, persistence, date, and report logic. `config.js` contains shop and application settings. `data/db.json` is the local application datastore. `docs/architecture.svg` documents the current architecture. There is no test directory or build output in the repository.

## Build, Test, and Development Commands

- `npm start` runs `node server.js` and starts the Express app on `PORT` or port 3000. The app writes operational changes to `data/db.json`.
- `npm test` is a placeholder script that prints “no test specified” and exits with an error; no test framework is configured.
- There is no build, lint, or formatting script. Do not describe a successful `npm test` as validation; use focused manual review until a test suite is added.

## Coding Style & Naming Conventions

Follow the existing JavaScript style: two spaces, single quotes, semicolons, CommonJS `require`, and `exports.name = function (...) {}` for library APIs. Use lower camel case for functions and variables; keep route paths lowercase and resource-oriented (for example, `/orders/:id`). Keep HTTP orchestration in `routes/` and reusable business rules in `lib/`. The browser code is plain JavaScript without a framework.

## Testing Guidelines

No automated tests or coverage requirements currently exist. For changes to checkout, GST, discounts, stock, or Khata, manually review both the affected library and every caller, especially `routes/orders.js`, `routes/reports.js`, and `lib/invoice.js`. Add focused automated tests when introducing a test framework; keep test data separate from `data/db.json`.

## Commit & Pull Request Guidelines

Git history is not present in this checkout, so existing commit conventions cannot be confirmed. Use short imperative subjects (for example, `Fix invoice GST slab lookup`). PRs should explain behavior changes, list verification performed, link related work when available, and include screenshots for visible UI changes. Call out any change to persisted JSON shape or billing calculations.

## Security & Data Handling

Do not commit real customer or transaction data. Avoid exposing credentials; `config.js` currently contains an admin key, so treat it as sensitive and replace it with environment-based configuration when changing configuration handling. Preserve a backup before any intentional migration of `data/db.json`.
