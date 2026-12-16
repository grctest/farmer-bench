import type { TSchema } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import type { JsonValue } from 'type-fest';
import { ApiError } from './errors.ts';

// @lat: [[operator-dashboard#Operator dashboard#Protocol and errors#Request parsing and ids#Request parsing]]
export const MAX_BODY_BYTES = 1_048_576;

export function assertJsonContentType(request: Request): void {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new ApiError(
      'UNSUPPORTED_MEDIA_TYPE',
      'Content-Type must be application/json',
    );
  }
}

function assertJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): void {
  assertJsonContentType(request);
  const declared = request.headers.get('content-length');
  if (declared !== null && Number(declared) > maxBytes) {
    throw new ApiError('PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
}

/**
 * Route transform for JSON body routes. Elysia parses the body before it
 * validates the schema, so this keeps the JSON content-type and declared-size
 * contract that {@link readJsonBody} enforces, then validates the parsed value
 * with the dashboard's bounded field details. The same schema is attached to
 * the route, so it is documented and Elysia validates it as well.
 */
export function jsonBodyTransform<T extends TSchema>(schema: T, label: string) {
  return ({
    request,
    body,
  }: {
    readonly request: Request;
    readonly body: unknown;
  }): void => {
    assertJsonBody(request);
    if (Value.Check(schema, body)) return;
    throw new ApiError('BAD_REQUEST', `Invalid ${label}`, {
      fields: [...Value.Errors(schema, body)].slice(0, 10).map((error) => ({
        path: error.path,
        message: error.message,
      })),
    });
  };
}

export async function readJsonBody(
  request: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<JsonValue | undefined> {
  assertJsonBody(request, maxBytes);
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    throw new ApiError('PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  const text = new TextDecoder().decode(buffer);
  if (text.trim().length === 0) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('BAD_REQUEST', 'Request body is not valid JSON');
  }
}

export function queryString(
  url: URL,
  name: string,
  options: { readonly maxLength?: number } = {},
): string | undefined {
  const value = url.searchParams.get(name);
  if (value === null) return undefined;
  if (value.length === 0) return undefined;
  const maxLength = options.maxLength ?? 256;
  if (value.length > maxLength) {
    throw new ApiError('BAD_REQUEST', `Query parameter ${name} is too long`);
  }
  return value;
}

export function queryInt(
  url: URL,
  name: string,
  options: {
    readonly min: number;
    readonly max: number;
    readonly fallback: number;
  },
): number {
  const raw = url.searchParams.get(name);
  if (raw === null || raw.length === 0) return options.fallback;
  if (!/^-?[0-9]+$/.test(raw)) {
    throw new ApiError(
      'BAD_REQUEST',
      `Query parameter ${name} must be an integer`,
    );
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) {
    throw new ApiError(
      'BAD_REQUEST',
      `Query parameter ${name} must be an integer`,
    );
  }
  return Math.min(options.max, Math.max(options.min, value));
}
