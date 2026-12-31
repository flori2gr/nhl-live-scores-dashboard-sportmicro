const API_BASE_URL = 'https://hockey.sportmicro.com';
const LIVE_MATCHES_PATH = '/matches-live';

export type SportmicroPayload = unknown;

export class SportmicroApiError extends Error {
  constructor(message: string, readonly statusCode = 502) {
    super(message);
    this.name = 'SportmicroApiError';
  }
}

/** Calls only the documented hockey live-matches resource from the server. */
export async function getLiveMatches(fetcher: typeof fetch = fetch): Promise<SportmicroPayload> {
  let response: Response;
  try {
    response = await fetcher(`${API_BASE_URL}${LIVE_MATCHES_PATH}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(12_000)
    });
  } catch {
    throw new SportmicroApiError('Could not reach Sportmicro. Check the connection and try again.');
  }

  if (!response.ok) {
    throw new SportmicroApiError(
      `Sportmicro returned HTTP ${response.status}. Try again later.`,
      response.status >= 400 && response.status < 500 ? response.status : 502
    );
  }

  try {
    return await response.json() as SportmicroPayload;
  } catch {
    throw new SportmicroApiError('Sportmicro returned a response that was not valid JSON.');
  }
}
