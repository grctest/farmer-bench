/** Provides versioned canonical envelopes and digests for domain models. */
import type { UnknownRecord } from 'type-fest';
import {
  CANONICAL_VERSION,
  canonicalHash,
  canonicalStringify,
} from '../../core/canonical.ts';

/** Structured canonical envelope exchanged between canonical callers. */
export interface CanonicalEnvelope<T> {
  readonly version: typeof CANONICAL_VERSION;
  readonly kind: string;
  readonly payload: T;
}

// @lat: [[state-model#State model#Canonical envelopes]]
/** Wraps a domain payload in a versioned canonical envelope. */
export function toCanonical<T>(kind: string, payload: T): CanonicalEnvelope<T> {
  if (kind.length === 0) {
    throw new TypeError('canonical kind must be non-empty');
  }
  return { version: CANONICAL_VERSION, kind, payload };
}

/** Encodes a domain model to canonical bytes for hashing and persistence. */
export function encodeCanonical<T>(kind: string, payload: T): string {
  return canonicalStringify(toCanonical(kind, payload));
}

/** Hashes a domain model independently of key insertion order. */
export function hashCanonical<T>(kind: string, payload: T): string {
  return canonicalHash(toCanonical(kind, payload));
}

/** Parses and validates a canonical envelope from unknown JSON. */
export function parseCanonicalEnvelope<T>(
  value: unknown,
): CanonicalEnvelope<T> {
  if (value === null || typeof value !== 'object') {
    throw new TypeError('canonical envelope must be an object');
  }
  const record = value as UnknownRecord;
  if (record['version'] !== CANONICAL_VERSION) {
    throw new TypeError(
      `unsupported canonical version: ${String(record['version'])}`,
    );
  }
  if (typeof record['kind'] !== 'string' || record['kind'].length === 0) {
    throw new TypeError('canonical envelope kind must be a non-empty string');
  }
  if (!Object.hasOwn(record, 'payload')) {
    throw new TypeError('canonical envelope is missing its payload');
  }
  // The envelope shape above is validated; only the domain payload keeps an
  // opaque type, decoded by the caller that knows T.
  return {
    version: CANONICAL_VERSION,
    kind: record['kind'],
    payload: record['payload'] as T,
  };
}

/** Round-trips a domain payload through canonical bytes and back. */
export function roundTripCanonical<T>(kind: string, payload: T): T {
  const encoded = encodeCanonical(kind, payload);
  const decoded = JSON.parse(encoded) as unknown;
  return parseCanonicalEnvelope<T>(decoded).payload;
}
