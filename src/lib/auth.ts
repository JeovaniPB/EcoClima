import type { NextRequest } from 'next/server';

/** Si INGEST_API_KEY está definida, exige `x-api-key` o `Authorization: Bearer <key>`. */
export function ingestAuthorized(req: NextRequest): boolean {
  const key = process.env.INGEST_API_KEY;
  if (!key) return true;
  const got = req.headers.get('x-api-key') ?? req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  return got === key;
}
