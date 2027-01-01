import { ParseError, ValidationError } from 'elysia';
import type { UnknownRecord } from 'type-fest';
import { isCatalogPinMismatchError } from '../../../farmbench/tools/tool-codes.ts';
import { requestIdFor } from './ids.ts';
import {
  type ApiErrorCode,
  type ApiErrorEnvelope,
  type ApiSuccessEnvelope,
  SCHEMA_VERSION,
} from './protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Protocol and errors#Error mapping]]
const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RUN_BUSY: 503,
  RUN_INVALID: 422,
  STORE_SCHEMA: 409,
  JOB_LIMIT: 429,
  SESSION_LIMIT: 429,
  TURN_INVALID: 400,
  TURN_CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: UnknownRecord;

  constructor(code: ApiErrorCode, message: string, details?: UnknownRecord) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    if (details !== undefined) this.details = details;
  }
}

export function statusForCode(code: ApiErrorCode): number {
  return STATUS_BY_CODE[code];
}

export function ok<T>(request: Request, data: T): ApiSuccessEnvelope<T> {
  return {
    kind: 'api_ok',
    schemaVersion: SCHEMA_VERSION,
    requestId: requestIdFor(request),
    data,
  };
}

export function errorEnvelope(
  request: Request,
  error: ApiError,
): ApiErrorEnvelope {
  return {
    kind: 'api_error',
    schemaVersion: SCHEMA_VERSION,
    requestId: requestIdFor(request),
    code: error.code,
    message: error.message,
    ...(error.details === undefined ? {} : { details: error.details }),
  };
}

export function badRequest(message: string, details?: UnknownRecord): ApiError {
  return new ApiError('BAD_REQUEST', message, details);
}

export function notFound(message = 'Resource not found'): ApiError {
  return new ApiError('NOT_FOUND', message);
}

export function forbidden(message = 'Request rejected'): ApiError {
  return new ApiError('FORBIDDEN', message);
}

export function unauthorized(
  message = 'Valid bearer token required',
): ApiError {
  return new ApiError('UNAUTHORIZED', message);
}

export function conflict(message: string): ApiError {
  return new ApiError('CONFLICT', message);
}

export function jobLimit(message: string): ApiError {
  return new ApiError('JOB_LIMIT', message);
}

export function internal(message = 'Internal server error'): ApiError {
  return new ApiError('INTERNAL', message);
}

export function isMissingFile(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}

export function isBusyError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes('sqlite_busy') || message.includes('database is locked')
  );
}

/**
 * Structural view of Elysia's ValidationError. The class is re-exported from
 * an unexported subpath of elysia, so TypeScript resolves it as `any`; this
 * keeps the mapping typed while still importing the runtime class from
 * 'elysia'.
 */
interface ElysiaValidationError extends Error {
  readonly type: string;
  readonly all: readonly {
    readonly path: string;
    readonly message: string;
  }[];
}

function isElysiaValidationError(
  error: unknown,
): error is ElysiaValidationError {
  return error instanceof ValidationError;
}

/** Bounded field list with the same shape the manual schema checks produced. */
function validationFields(error: ElysiaValidationError): UnknownRecord {
  return {
    fields: error.all.slice(0, 10).map((entry) => ({
      path: entry.path,
      message: entry.message,
    })),
  };
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isElysiaValidationError(error)) {
    return new ApiError(
      'BAD_REQUEST',
      `Invalid ${error.type}`,
      validationFields(error),
    );
  }
  if (error instanceof ParseError) {
    return new ApiError('BAD_REQUEST', 'Request body could not be parsed');
  }
  if (isMissingFile(error)) {
    return notFound('Resource not found');
  }
  if (isBusyError(error)) {
    return new ApiError('RUN_BUSY', 'Run store is busy; retry shortly');
  }
  if (error instanceof RangeError) {
    return new ApiError('BAD_REQUEST', error.message);
  }
  if (error instanceof TypeError) {
    if (isCatalogPinMismatchError(error)) {
      return new ApiError('RUN_INVALID', error.message, {
        toolResultCode: 'CATALOG_PIN_MISMATCH',
      });
    }
    return new ApiError('RUN_INVALID', error.message);
  }
  return internal();
}
