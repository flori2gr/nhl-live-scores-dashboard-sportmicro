'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type LiveResponse = { data: unknown; fetchedAt: string };

function formatTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(new Date(value));
}

export default function Dashboard() {
  const [data, setData] = useState<unknown>(null);
  const [hasResponse, setHasResponse] = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/matches-live', { cache: 'no-store' });
      const body = await response.json() as LiveResponse | { error?: string };
      if (!response.ok || !('data' in body)) {
        throw new Error('error' in body && body.error ? body.error : `Request failed (${response.status}).`);
      }
      setData(body.data);
      setHasResponse(true);
      setFetchedAt(body.fetchedAt);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load hockey data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const records = Array.isArray(data) ? data : data === null ? [] : [data];
  const filteredRecords = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return records;
    return records.filter((record) => JSON.stringify(record).toLocaleLowerCase().includes(term));
  }, [records, query]);

  return (
    <main className="min-h-screen bg-rink-950 px-4 py-7 text-slate-100 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 border-b border-rink-700 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-rink-400">
              <span className="inline-block h-2 w-2 rounded-full bg-rink-500" aria-hidden="true" />
              Sportmicro · Hockey data
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Live match feed</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              A clear view of the documented live hockey response. Fields are shown as supplied, without assuming a score or status schema.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="min-h-11 rounded-lg border border-rink-700 bg-rink-800 px-4 py-2 text-sm font-semibold text-rink-400 transition hover:border-rink-500 hover:bg-rink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rink-500 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? 'Loading…' : 'Refresh feed'}
          </button>
        </header>

        <section aria-labelledby="feed-heading">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="feed-heading" className="text-lg font-semibold">Current response</h2>
              <p className="mt-1 text-sm text-slate-400" aria-live="polite">
                {fetchedAt ? `Last successful fetch: ${formatTime(fetchedAt)} · refreshes every minute` : 'Waiting for the first response'}
              </p>
            </div>
            <label className="block w-full sm:max-w-xs">
              <span className="sr-only">Search response data</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search returned data…"
                className="min-h-11 w-full rounded-lg border border-rink-700 bg-rink-900 px-3 text-sm text-white placeholder:text-slate-500 focus:border-rink-500 focus:outline-none focus:ring-2 focus:ring-rink-500/30"
              />
            </label>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-rose-900 bg-rose-950/50 p-4 text-sm text-rose-200">
              <p className="font-semibold">Could not update the live feed</p>
              <p className="mt-1">{error}{fetchedAt ? ' Showing the last successful response, if available.' : ''}</p>
            </div>
          )}

          {loading && !hasResponse ? (
            <div className="rounded-xl border border-rink-700 bg-rink-900 p-8 text-center text-sm text-slate-300" role="status">
              Contacting Sportmicro for the live hockey feed…
            </div>
          ) : data === null ? (
            <div className="rounded-xl border border-rink-700 bg-rink-900 p-8 text-center">
              <p className="font-semibold">Live data is unavailable right now</p>
              <p className="mt-2 text-sm text-slate-400">Check your connection or the server configuration, then refresh to try again.</p>
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-rink-700 bg-rink-900 p-8 text-center">
              <p className="font-semibold">No live records returned</p>
              <p className="mt-2 text-sm text-slate-400">Sportmicro returned an empty response. The feed will check again automatically in one minute.</p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="rounded-xl border border-rink-700 bg-rink-900 p-8 text-center text-sm text-slate-400">
              No response records match “{query}”. Clear the search to see all returned data.
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs text-slate-500">{filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}{query ? ' matching your search' : ' returned'}</p>
              <div className="space-y-3">
                {filteredRecords.map((record, index) => (
                  <article key={index} className="overflow-hidden rounded-xl border border-rink-700 bg-rink-900">
                    <div className="flex items-center justify-between border-b border-rink-700 px-4 py-3">
                      <h3 className="text-sm font-semibold text-rink-400">Response record {index + 1}</h3>
                      <span className="text-xs text-slate-500">Provider fields</span>
                    </div>
                    <pre className="overflow-x-auto p-4 text-xs leading-6 text-slate-200 sm:text-sm"><code>{JSON.stringify(record, null, 2)}</code></pre>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <footer className="mt-10 border-t border-rink-700 pt-5 text-xs leading-5 text-slate-500">
          Live hockey response via <a className="text-rink-400 underline decoration-rink-700 underline-offset-4 hover:text-rink-300" href="https://sportmicro.com" target="_blank" rel="noreferrer">Sportmicro</a>.
          This demo displays the source payload as-is; the provided API reference does not define live-match fields or document an NHL-only live filter. Data availability depends on the upstream service.
        </footer>
      </div>
    </main>
  );
}
