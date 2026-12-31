import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLiveMatches, SportmicroApiError } from './sportmicro';

const jsonResponse = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json' }
});

test('requests the documented live matches resource and returns its JSON payload', async () => {
  let requestedUrl = '';
  const result = await getLiveMatches(async (input, init) => {
    requestedUrl = String(input);
    assert.equal(init?.method, 'GET');
    return jsonResponse([{ provider_record: true }]);
  });

  assert.equal(requestedUrl, 'https://hockey.sportmicro.com/matches-live');
  assert.deepEqual(result, [{ provider_record: true }]);
});

test('turns upstream HTTP failures into an actionable API error', async () => {
  await assert.rejects(
    () => getLiveMatches(async () => jsonResponse({ message: 'unavailable' }, 503)),
    (error: unknown) => error instanceof SportmicroApiError && error.statusCode === 502 && error.message.includes('503')
  );
});

test('handles an invalid JSON response', async () => {
  await assert.rejects(
    () => getLiveMatches(async () => new Response('not json', { status: 200 })),
    (error: unknown) => error instanceof SportmicroApiError && error.message.includes('valid JSON')
  );
});

test('handles network errors without leaking transport details', async () => {
  await assert.rejects(
    () => getLiveMatches(async () => { throw new Error('private transport detail'); }),
    (error: unknown) => error instanceof SportmicroApiError && !error.message.includes('private transport detail')
  );
});
