# LoafLink UI

Standalone React and Vite frontend for creating short links, QR codes, and barcodes. Includes Google authentication, local test accounts, history, duplicate review, bulk processing, and interactive browser extension and Zapier demos.

## Run locally

Use Node.js 20.19+ on the 20.x line or Node.js 22.12+ and npm.

```sh
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
```

Open [LoafLink](http://localhost:5173). Local username and password accounts remain available for testing.

## Google sign-in

- Create a Google OAuth Web application client, configure its consent screen and add `http://localhost:5173` to Authorized JavaScript origins. Add test users if the consent screen is in testing mode.
- Copy `.env.example` to `.env.local` and set `VITE_GOOGLE_CLIENT_ID` to the web client ID. Restart Vite after changing environment variables. The client ID is public; never put a client secret in a Vite environment variable.
- Run the backend at `http://localhost:8000`. Vite proxies `/api/*` to it, so `/api/auth/google` reaches `/auth/google` without backend CORS configuration. For production, configure `VITE_API_BASE_URL` and provide a matching reverse proxy or backend CORS policy; the Vite development proxy does not apply to production.
- The backend must validate Google ID tokens (including signature, issuer, audience and expiry), issue LoafLink access tokens, and implement `POST /auth/google`, `GET` and `PUT /users/my-profile`, and `POST /auth/logout`. Authenticated requests use the LoafLink bearer token.
- The access token and returned profile are stored in tab-scoped session storage. They are accessible to JavaScript; use a hardened cookie-based session if stronger protection from token theft via XSS is required. The server revokes the session on sign-out.

## Build and preview

```sh
npm run build
npm run preview
```

## Demo data

- Local username accounts and integrations are simulated. Google sign-in requires the backend and Google client configuration above. Analytics uses sample data.
- Local accounts, connections, and generated items live in browser storage for the current origin. Keep using the same hostname and port to see previous results. Use test data only.
- Local short links work only in the browser and origin that created them. Downloaded codes encode the original URL directly.
- To start a separate history without changing accounts, set `VITE_DEMO_HISTORY_RUN` to a new name in `.env.development.local` and restart Vite.

## Project files

- `src/` contains React components, styles, and local demo logic.
- `public/` contains images and downloadable CSV and Excel templates.
- `design/` contains the brand and interface references.
