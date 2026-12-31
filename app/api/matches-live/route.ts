import { NextResponse } from 'next/server';
import { SportmicroApiError, getLiveMatches } from '../../../src/lib/sportmicro';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getLiveMatches();
    return NextResponse.json({ data, fetchedAt: new Date().toISOString() });
  } catch (error) {
    const status = error instanceof SportmicroApiError ? error.statusCode : 502;
    const message = error instanceof Error ? error.message : 'Unable to load live hockey data.';
    return NextResponse.json({ error: message }, { status });
  }
}
