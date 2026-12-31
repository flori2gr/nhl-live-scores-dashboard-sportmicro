# NHL Live Scores Dashboard with Sportmicro API

A small, developer-focused hockey live-feed dashboard built with Next.js, React, TypeScript, and Tailwind CSS. It requests Sportmicro's documented `GET /matches-live` resource on the server, exposes it through a same-origin route, and lets you inspect and search the returned JSON in the browser.

**Powered by Sportmicro.** [Sportmicro](https://sportmicro.com) · [Documentation portal](https://docs.sportmicro.com/) · [Hockey OpenAPI reference](https://docs.sportmicro.com/openapi/hockey.json)

> **Coverage boundary:** The supplied OpenAPI reference lists `/matches-live` but does not document its response schema, query parameters, or a way to filter that endpoint to the NHL. This app therefore shows the returned hockey payload as-is. It does not claim that every returned match is NHL data, infer score/status fields, or fabricate live events.

## Features

- Server-side Sportmicro client; the browser calls only this app's `/api/matches-live` route.
- Manual refresh and automatic refresh every 60 seconds, matching the reference's recommended call frequency for live data.
- Search across the returned record JSON.
- Distinct initial loading, empty response, upstream error, and no-match states. A failed refresh preserves the last successful payload and indicates that it may be stale.
- TypeScript integration boundary (`unknown`) that avoids asserting undocumented response fields.
- No live service or credential required for unit tests.

## Screenshot

No screenshot is included. Run the app locally to see the live interface; its content depends on Sportmicro's current response and availability.

## Requirements

- Node.js 18.17 or newer (Next.js 14 requirement).
- npm.
- Network access to `https://hockey.sportmicro.com` to load live data.

## Install and run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). Build and run the production app with:

```bash
npm run build
npm start
```

Run the offline unit tests with:

```bash
npm test
```

The tests use mocked `fetch` responses and do not require Sportmicro access.

## Environment variables and authentication

`.env.example` includes `SPORTMICRO_API_KEY` so a deployment can keep a provider credential in server-only configuration if its account's separately supplied instructions require one. **The supplied Sportmicro hockey OpenAPI document declares no security scheme**, so this project deliberately does not send that variable in an invented authorization header or expose it to the browser. The documented endpoint is requested without authentication headers. If your account requires authentication, confirm the correct mechanism with Sportmicro before adding it to the server client. Never put a private key in a `NEXT_PUBLIC_` variable.

## API usage

The reusable server-side client calls only the documented live resource:

```ts
import { getLiveMatches } from './src/lib/sportmicro';

const providerPayload = await getLiveMatches(); // typed unknown: schema is not in the reference
```

The browser uses the app route instead of contacting Sportmicro directly:

```ts
const response = await fetch('/api/matches-live', { cache: 'no-store' });
const result: { data?: unknown; fetchedAt?: string; error?: string } = await response.json();
```

The upstream path is `GET https://hockey.sportmicro.com/matches-live`, as listed in the [hockey API reference](https://docs.sportmicro.com/openapi/hockey.json). The route relays provider errors as actionable JSON errors. The UI does not assume undocumented fields or interpret values as authoritative scores or statuses.

## Project structure

```text
app/
  api/matches-live/route.ts  Server-side same-origin data route
  globals.css               Tailwind entry and global styles
  layout.tsx                Root layout and page metadata
  page.tsx                  Dashboard entry point
src/
  components/dashboard.tsx  Polling, search, and UI states
  lib/sportmicro.ts         Dedicated Sportmicro transport client
  lib/sportmicro.test.ts    Offline transport-boundary tests
tailwind.config.ts
```

## Contributing

Contributions are welcome. Keep API paths and parameters aligned with the published Sportmicro documentation, avoid treating unknown values as zero, and add deterministic mocked tests for transport changes. Before opening a pull request, run `npm test` and `npm run build`.

## Limitations

- The supplied live endpoint documentation has no response schema or filter parameters. The UI renders raw payload records rather than named team, score, or status fields.
- No documented NHL-specific filter is available for `/matches-live`; an NHL-only feed cannot be verified with the supplied reference.
- The reference declares no API key authentication scheme; the project does not guess one.
- Refresh is browser-timer based and stops when the page is closed. This is a demonstration, not a push/WebSocket service or a durable caching layer.
- Upstream availability and coverage are outside this project's control.

## License

MIT. See [LICENSE](./LICENSE).
