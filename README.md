# LoafLink UI

Standalone React and Vite frontend for creating short links, QR codes, and barcodes. Includes local test accounts, history, duplicate review, bulk processing, and interactive browser extension and Zapier demos.

## Run locally

Use Node.js 20.19+ on the 20.x line or Node.js 22.12+ and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5190 --strictPort
```

Open [LoafLink](http://127.0.0.1:5190). Choose **Sign up** with a test password or **Continue with Google (demo)**.

## Build and preview

```sh
npm run build
npm run preview
```

## Demo data

- No backend, database, or API credentials are required. Google sign-in and integrations are simulated. Analytics uses sample data.
- Local accounts, connections, and generated items live in browser storage for the current origin. Keep using the same hostname and port to see previous results. Use test data only.
- Local short links work only in the browser and origin that created them. Downloaded codes encode the original URL directly.
- To start a separate history without changing accounts, set `VITE_DEMO_HISTORY_RUN` to a new name in `.env.development.local` and restart Vite.

## Project files

- `src/` contains React components, styles, and local demo logic.
- `public/` contains images and downloadable CSV and Excel templates.
- `design/` contains the brand and interface references.
