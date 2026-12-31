---
title: "How to Build a Hockey Live-Feed Dashboard with Sportmicro"
description: "Build a server-backed hockey data dashboard with Next.js, TypeScript, safe API boundaries, polling, and explicit loading and error states."
tags: typescript, api, opensource, hockey
---

# How to Build a Hockey Live-Feed Dashboard with Sportmicro

A live-sports interface can look deceptively simple: fetch an endpoint, render a list, and add a refresh button. The real implementation decisions start when the response shape is unclear, the upstream service fails, or a page refreshes more often than the data source recommends.

This tutorial walks through the useful parts of a small **Next.js, React, TypeScript, and Tailwind CSS** hockey dashboard. It uses the Sportmicro hockey API as its data source. The example is intentionally conservative: the supplied [hockey OpenAPI reference](https://docs.sportmicro.com/openapi/hockey.json) documents a `GET /matches-live` resource, but does not include that endpoint's response schema, query parameters, or an NHL-only filter. The application therefore displays provider records as raw JSON instead of guessing at team, score, or status properties.

The companion source is the `nhl-live-scores-dashboard-sportmicro` repository. The data integration is an implementation example, not a claim of complete NHL coverage.

## 1. Start with the contract, not the card design

Before writing a component, inspect what the API documentation actually promises. The reference identifies the hockey base URL as `https://hockey.sportmicro.com` and lists `/matches-live`. It does not describe the returned live-match fields. Other hockey resources may have documented query parameters, but that does not mean those parameters work on this live endpoint.

That boundary influences the application in two ways:

1. The UI treats provider data as `unknown` at the integration edge.
2. The dashboard does not label arbitrary response values as a score or game state.

This may look less polished than inventing a familiar `homeTeam`/`awayTeam` model, but it gives developers an honest view of the actual response and avoids turning an undocumented assumption into an application contract.

## 2. Keep the upstream request on the server

The project puts transport logic in a dedicated client. It requests only the documented resource and gives network, HTTP, and malformed-JSON failures a predictable error shape:

```ts
const API_BASE_URL = 'https://hockey.sportmicro.com';
const LIVE_MATCHES_PATH = '/matches-live';

export class SportmicroApiError extends Error {
  constructor(message: string, readonly statusCode = 502) {
    super(message);
    this.name = 'SportmicroApiError';
  }
}

export async function getLiveMatches(fetcher: typeof fetch = fetch): Promise<unknown> {
  const response = await fetcher(`${API_BASE_URL}${LIVE_MATCHES_PATH}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000)
  });

  if (!response.ok) {
    throw new SportmicroApiError(`Sportmicro returned HTTP ${response.status}. Try again later.`);
  }
  return response.json() as Promise<unknown>;
}
```

The repository adds error handling around the network call and JSON parse as well, so a DNS failure or invalid response does not escape as an unhelpful raw exception. Dependency-injecting `fetch` gives unit tests a simple transport boundary: tests can provide a deterministic response without contacting Sportmicro.

A Next.js route handler then becomes the browser-facing boundary. It calls the client on the server and returns a small envelope containing the provider payload and the time the app fetched it. The browser requests `/api/matches-live`; it does not need to know the upstream host or receive any provider credential.

## 3. Do not guess at authentication

Credentials are commonly supplied through server-side environment variables, never committed to source control or exposed through a `NEXT_PUBLIC_` variable. There is a nuance in this specific integration: the supplied Sportmicro OpenAPI document declares no security scheme.

The repository includes `SPORTMICRO_API_KEY` in `.env.example` as a server-only configuration slot, but does not put it in an invented `Authorization` header. If account-specific instructions require authentication, confirm the correct mechanism with Sportmicro before modifying the client. An environment variable name alone does not tell us whether a provider expects a bearer token, a custom header, or another mechanism.

This is a useful general rule: do not infer auth behavior from a project label or a variable name. Check the provider contract and keep secrets out of client bundles.

## 4. Model loading, empty, and failure separately

A blank list is ambiguous. It can mean that the service returned no current records, that the request has not completed, or that the request failed. The dashboard tracks those states separately:

- **Loading:** the first request is pending.
- **Empty:** a successful response contains no records.
- **Error before any success:** the user sees an unavailable message and a refresh action.
- **Error after a success:** the previous response remains visible, accompanied by an alert that the update failed.

That last choice avoids replacing usable data with an empty screen during a transient outage. The interface also retains the last successful fetch time, so the user can see that the content could be stale.

The code does not silently convert missing values to zero or manufacture a default match. It formats each returned record as JSON and uses that same representation for simple local search. Once a documented schema is available, the raw view can be replaced with typed, field-aware components without changing the transport boundary.

## 5. Poll in line with the documented update cadence

The dashboard has a manual refresh button and a one-minute browser timer. The supplied Sportmicro reference says live and today's matches are updated every minute and recommends limiting calls to one per minute for those matches. Polling more frequently would add traffic without a documented freshness benefit.

This approach is deliberately modest. It is not a WebSocket connection, push service, shared cache, or durable job. A browser timer stops when the page is closed, and every visitor can issue their own request. A production system with many clients may need server-side request coalescing and a cache with a freshness policy appropriate to the data. Those capabilities should be introduced with measured traffic and provider guidance, not pretended by a front-end timer.

The UI's polling does not claim that every response represents a new event. It simply fetches the current endpoint response and replaces the currently displayed payload after a successful request. If an application later needs event-by-event reconciliation, it should first establish documented identifiers, timestamps, and update semantics. The reference supplied for this example does not provide those fields, so no reconciliation logic is asserted here.

## 6. Test success and failure without live credentials

A transport function can be tested with a stub `fetch` implementation:

```ts
const result = await getLiveMatches(async (input) => {
  assert.equal(String(input), 'https://hockey.sportmicro.com/matches-live');
  return new Response(JSON.stringify([{ source_value: true }]), { status: 200 });
});
```

The repository's Node test runner covers successful JSON, upstream HTTP failure, invalid JSON, and network failure. These tests are deterministic, do not need a real API key, and verify the endpoint URL at the boundary. Keeping test fixtures obviously synthetic and local also avoids presenting sample data as a real live match.

For real manual testing, configure the application, start Next.js, and let the UI make an actual upstream request. That check depends on network access and upstream availability, so it is not part of the offline unit suite.

## 7. Run the example

With Node.js 18.17 or newer and npm installed:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Run the validation commands with:

```bash
npm test
npm run build
```

The app includes an `.env.example`, but the documented endpoint is requested without an auth header for the reason described above. `npm test` uses mocked responses and is safe to run offline.

## What this implementation does—and does not—do

Implemented behavior includes a server-side Sportmicro fetch layer, a same-origin Next.js route, one-minute polling, search over returned records, and explicit loading, empty, error, and stale-last-success states.

It does **not** claim to filter the live endpoint to the NHL, expose named score/status fields, reconcile event updates, or provide a live push channel. Those boundaries follow from the supplied API reference rather than from a missing front-end feature. For more information about Sportmicro, visit [sportmicro.com](https://sportmicro.com) and the [documentation portal](https://docs.sportmicro.com/).

A good sports-data demo should make it easy to see what the provider actually returns—and just as easy to see what the application is not entitled to assume.
