# OcuPharm

OcuPharm brings together medication search, available FDA label information,
and publicly reported adverse events to support ophthalmic medication
research.

## Features

- Search standardized medication names and RxCUIs with RxNorm.
- Retrieve medication labels and adverse-event reports from openFDA.
- Save reports in PostgreSQL and view basic safety summaries.
- Sign up and sign in with email verification. All four account roles share
  the same workspace.

OcuPharm is a research tool, not medical advice. An adverse-event report does
not prove that a medication caused an effect.

## Run locally

You need Node.js, npm, a PostgreSQL database (such as Neon), and a Resend
account for verification emails.

1. Install dependencies:

   ```powershell
   npm install
   npm install --prefix frontend
   ```

2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `SESSION_SECRET`,
   `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, and `APP_BASE_URL`.

   Generate a session secret with:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   For local Resend testing, use
   `AUTH_FROM_EMAIL="OcuPharm <onboarding@resend.dev>"`. Resend's test sender
   only delivers to the email address registered with your Resend account.
   Never commit `.env` or share your API key.

3. Create the database tables:

   ```powershell
   npm run db:setup
   ```

4. Start the API in one terminal:

   ```powershell
   npm run dev
   ```

   Start the frontend in a second terminal:

   ```powershell
   npm run dev --prefix frontend
   ```

   Open the URL printed by Vite, usually `http://localhost:5173`. The API
   runs on port `3000`.

## Main endpoints

- `GET /api/v1/medications/search?q=latanoprost`
- `GET /api/v1/medications/:rxcui/labels`
- `GET /api/v1/medications/:rxcui/events`
- `GET /api/v1/medications/:rxcui/analytics`
- Authentication endpoints: `/api/v1/auth`



## Notes

- Analytics include only reports fetched and saved by OcuPharm.
- Medication search is not limited to ophthalmic products.
- The medication-data endpoints are public; the workspace UI requires a
  verified account.
- For sending verification emails to other people, configure a verified
  sending domain with Resend.

Frontend checks: `npm --prefix frontend run build` and
`npm --prefix frontend run lint`. Backend tests are kept in a local,
Git-ignored file and are not included in repository clones.
