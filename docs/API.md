# OcuPharm API

This document describes the HTTP API available to the frontend. While the
backend is running locally, the base URL is `http://localhost:3000`.

Medication-data endpoints use `GET` and return JSON. Authentication endpoints
use `POST` with a JSON request body where noted.

## Check that the API is running

### `GET /health`

Returns:

```json
{
  "status": "OK"
}
```

## Create and access an account

Authentication endpoints are under `/api/v1/auth`. Signup supports the roles
`student`, `researcher`, `healthcare-professional`, and `patient`. Roles are
self-selected and currently share the same workspace; selecting a role does
not verify professional credentials.

The workspace UI requires a verified session. Medication-data endpoints remain
public in this MVP because they return information from public sources.

### `POST /api/v1/auth/signup`

Creates an account and emails a one-time verification link. Passwords must be
12–128 characters.

```json
{
  "email": "you@example.com",
  "password": "a-long-unique-password",
  "role": "student"
}
```

Returns `201` when the account is created and the email is sent. The link
expires after 24 hours. If email delivery fails, the account remains
unverified; use the resend endpoint below.

### `POST /api/v1/auth/verification/resend`

Requests another verification email:

```json
{
  "email": "you@example.com"
}
```

Returns the same `202` response whether or not an unverified account exists,
so the endpoint does not reveal account registrations.

### `POST /api/v1/auth/verification/confirm`

Verifies an email using the one-time token from the email link:

```json
{
  "token": "the-token-from-your-email"
}
```

Tokens expire after 24 hours and cannot be reused.

### `POST /api/v1/auth/login`

Signs in a verified account and sets an HTTP-only session cookie:

```json
{
  "email": "you@example.com",
  "password": "a-long-unique-password"
}
```

An unverified account receives `403` with code `email_not_verified`.
Successful sign-in returns the account's `id`, `email`, and `role`.

### `GET /api/v1/auth/session`

Returns the signed-in account using the session cookie. Returns `401` if no
valid verified session exists.

### `POST /api/v1/auth/logout`

Destroys the current session and clears its cookie. Returns `204` on success.

### Configure email and sessions

Copy `.env.example` to `.env`, then configure `DATABASE_URL`,
`SESSION_SECRET`, `RESEND_API_KEY`, `AUTH_FROM_EMAIL`, and `APP_BASE_URL`.
Use a persistent random secret of at least 32 characters for
`SESSION_SECRET`; never commit `.env` or share the Resend API key. In
production, `APP_BASE_URL` must use HTTPS and `AUTH_FROM_EMAIL` must be an
address on a domain verified with Resend.

After setting up the database connection, run `npm run db:setup` to create the
user, verification-token, and session tables. Start the API with `npm run dev`
and the frontend with `npm run dev --prefix frontend`.

## Find medications

### `GET /api/v1/medications/search`

Searches RxNorm medication concepts by name.

| Parameter | Required | Description |
| --- | --- | --- |
| `q` | Yes | Medication name, for example `latanoprost` |
| `page` | No | Positive page number; defaults to `1` |

The API returns up to 20 results per page. Each medication includes its RxCUI,
name, and RxNorm term type (`tty`). Use the RxCUI to request its label,
adverse-event reports, or analytics.

Example:

```text
GET /api/v1/medications/search?q=latanoprost&page=1
```

Response shape:

```json
{
  "query": "latanoprost",
  "page": 1,
  "pageSize": 20,
  "totalResults": 1,
  "totalPages": 1,
  "medications": [
    {
      "rxcui": "123456",
      "name": "latanoprost 0.05 MG/ML Ophthalmic Solution",
      "tty": "SCD"
    }
  ]
}
```

## Get FDA label information

### `GET /api/v1/medications/:rxcui/labels`

Returns up to 100 FDA labels for the RxCUI. Label sections vary by product,
so some properties may be absent.

Example:

```text
GET /api/v1/medications/123456/labels
```

The response contains `source`, `totalResults`, `returnedResults`, and a
`labels` array. Each label may include `indicationsAndUsage`, `warnings`,
`dosageAndAdministration`, `contraindications`, `adverseReactions`,
`drugInteractions`, `overdosage`, `useInSpecificPopulations`,
`storageAndHandling`, and `howSupplied`.

## Get adverse-event reports

### `GET /api/v1/medications/:rxcui/events`

Returns a previously saved page when available. Otherwise, it fetches one page
of openFDA adverse-event reports and saves the summaries in Neon. A page
contains up to 20 reports.

| Parameter | Required | Description |
| --- | --- | --- |
| `page` | No | Positive page number; defaults to `1` |
| `refresh` | No | Set to `true` to bypass saved pages and request current data from openFDA |

Example:

```text
GET /api/v1/medications/123456/events?page=1
```

The response includes the RxCUI, `medicationRoute`, pagination details, and
an `events` array. Each event contains a report ID, received date, seriousness
value, and reactions with their term, outcome, and organ category. `cached`
and `cachedAt` indicate whether the response came from saved data and when it
was last fetched.

The first request for a page may wait for openFDA. OcuPharm saves the page so
repeat requests can use it without waiting for FDA. If only older report
summaries are available, the response source is `OcuPharm saved reports` and
`totalReports` counts the reports saved in OcuPharm, not the full FDA total.
Use `?refresh=true` to request a fresh page; the response then includes
openFDA's total. Recently used pages are also held in the API process for 15
minutes; after an API restart, OcuPharm reads the saved page or summaries from
Neon instead.

For medicines identified as non-ophthalmic, the response focuses on eye and
unclassified reactions. Consequently, `returnedReports` can be lower than
`pageSize`. All reactions are saved before this display filtering. Request
each page that should be included in later analytics.

## Get saved-report analytics

### `GET /api/v1/medications/:rxcui/analytics`

Summarizes the reports and reactions currently saved in Neon for one RxCUI.
This endpoint does not fetch new reports from the FDA.

Example:

```text
GET /api/v1/medications/123456/analytics
```

The response contains:

- `medicationRoute`: the route last saved for the medication.
- `summary`: saved report totals and counts marked serious, not serious, or
  with unknown seriousness.
- `reactionCategories`: counts by organ category.
- `commonReactions`: the ten most frequent reaction terms.
- `dataCoverage` and `interpretationNote`: important limits on interpreting
  the data.

For categories and reaction terms, `occurrences` counts saved reaction entries;
`reports` counts distinct reports containing them. These are counts of reports
submitted to FDA, not proof that the medication caused a reaction. Analytics
only cover pages that OcuPharm has fetched and saved.

## Error responses

Errors use this JSON shape:

```json
{
  "error": "A message describing the problem."
}
```

Common status codes:

| Status | Meaning |
| --- | --- |
| `400` | Invalid request parameters or authentication input |
| `401` | No valid authenticated session |
| `403` | Email address has not been verified |
| `404` | No matching FDA data, or no saved analytics data for the RxCUI |
| `409` | An account with that email already exists |
| `429` | Too many authentication attempts |
| `502` | RxNorm or openFDA could not complete the request |
| `500` | Could not save or read data in Neon |
| `503` | Verification email could not be sent |

## Frontend integration note

The API currently has no CORS middleware. A frontend served from a different
origin (such as a separate development port) will need CORS configured before
the browser can call this API. A frontend served from the same origin does not
need that extra configuration.
