# OcuPharm API

This document describes the HTTP API available to the frontend. While the
backend is running locally, the base URL is `http://localhost:3000`.

All endpoints use `GET` and return JSON. No request body is needed.

## Check that the API is running

### `GET /health`

Returns:

```json
{
  "status": "OK"
}
```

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
| `400` | Missing or invalid search parameters, page, or RxCUI |
| `404` | No matching FDA data, or no saved analytics data for the RxCUI |
| `500` | Could not save or read data in Neon |
| `502` | RxNorm or openFDA could not complete the request |

## Frontend integration note

The API currently has no CORS middleware. A frontend served from a different
origin (such as a separate development port) will need CORS configured before
the browser can call this API. A frontend served from the same origin does not
need that extra configuration.
