# LoafLink UI

React and Vite frontend for the LoafLink FastAPI backend. Account authentication, profile editing, and individual short links, QR codes and barcodes use the backend. Bulk upload, integrations and analytics remain browser demos; their results are not backend history.

Use Node.js 20.19+ on the 20.x line or Node.js 22.12+.

## Local setup

1. Start the FastAPI project at `/Users/zheju/VS Code/LoafLink_api` on `http://localhost:8000` with its PostgreSQL database and configuration. Follow its `loaflink-api.md` and install `fastapi/requirements.txt` in the backend Python environment. For example, from its `fastapi` directory run `uvicorn loaflink_api.main:app --reload --host 127.0.0.1 --port 8000`.
2. For Google sign-in set the backend `GOOGLE_CLIENT_ID` to the same web client ID as the UI, `LOAFLINK_COOKIE_SECURE=false` for local HTTP, and `LOAFLINK_FRONTEND_ORIGINS=http://localhost:5173`. Follow the backend documentation for database migrations: its refresh session and PNG storage migrations are required for existing databases. The backend documentation references migration files that may need to be obtained from the backend maintainers if absent from the checkout. Restart the backend after changing configuration.
3. In Google Cloud, add `http://localhost:5173` under the web OAuth client's Authorized JavaScript origins. Configure its consent screen and, if it is in testing mode, add test users.
4. In this UI project, create `.env.local` from `.env.example` if needed and set `VITE_GOOGLE_CLIENT_ID` to that web client ID. Do not put a client secret in a Vite variable. Restart Vite when changing environment variables.
5. Run:

```sh
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Open http://localhost:5173. If port 5173 is already in use, check whether the existing server is serving this project before starting another.

Vite proxies `/api/*` to `http://localhost:8000` and rewrites the refresh cookie path from `/auth` to `/api/auth`. All browser API requests include credentials. Use the same hostname (`localhost`) consistently: `127.0.0.1` is a different cookie host. Google access tokens refresh using the HttpOnly cookie before expiry or after a 401; password sessions use their backend-issued lifetime. Access tokens and the profile are stored in tab-scoped session storage, accessible to JavaScript. A Google session can be restored from the refresh cookie.

The Vite proxy only runs in development. Production requires a reverse proxy with equivalent API routing and cookie-path handling, or a properly configured same-site API origin and CORS/CSRF policy. Set `VITE_API_BASE_URL` as needed and `VITE_PUBLIC_API_ORIGIN` to the origin serving the QR/barcode redirect URLs. Never expose a client secret in frontend code.

## Test

```sh
npm run build
node --test tests/api.test.mjs
```

With both servers running, sign up or sign in, update and reload your profile, create each resource type, inspect its detail and image, and delete a QR code, barcode, or your own custom short link. The backend only permits deletion of custom short links by their original creator; automatic short links cannot be deleted. Test Google refresh by allowing an access token to expire (or using a short test TTL on a test backend), reloading, and checking that the account remains signed in; then sign out and confirm the session is revoked.

QR images currently render the selected color but not all saved designer options. The frontend preview is illustrative. Barcode and QR images returned by the backend encode tracking URLs.

## Project files

- `src/` contains the React frontend and API client.
- `public/` contains images and downloadable templates.
- `design/` contains brand and interface references.
