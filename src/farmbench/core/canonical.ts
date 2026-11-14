/** Encodes supported values as canonical JSON and hashes them for stable run identity. */
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

const TYPE_TAG = '$farmbenchType';
const UTF8 = new TextEncoder();
/** Shared canonical version constant used across canonical calculations. */
export const CANONICAL_VERSION = 1;

/** Serializes supported state values with stable ordering and strict JSON semantics. */
export function canonicalStringify(value: unknown): string {
  return encode(value, new Set<object>());
}

/** Hashes canonical bytes with an explicit version domain to prevent cross-format reuse.
 *
 * Single-vendor SHA-256 (@noble/hashes, like the RNG's blake2b); the digest is
 * byte-identical to the former Bun.CryptoHasher computation.
 */
export function canonicalHash(value: unknown): string {
  return bytesToHex(
    sha256(
      UTF8.encode(
        `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringify(value)}`,
      ),
    ),
  );
}

/** Hashes a UTF-8 string with SHA-256 and returns lowercase hex. */
export function sha256HexUtf8(value: string): string {
  return bytesToHex(sha256(UTF8.encode(value)));
}

/** Recursively encodes values while tracking the current recursion path for cycles. */
function encode(value: unknown, active: Set<object>): string {
  if (value === null) {
    return 'null';
  }

  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError('Canonical JSON does not allow non-finite numbers');
    }
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw new TypeError(
        'Canonical JSON integer values must be safe integers',
      );
    }
    return Object.is(value, -0) ? '0' : JSON.stringify(value);
  }

  if (typeof value !== 'object') {
    throw new TypeError(
      `Canonical JSON does not allow values of type ${typeof value}`,
    );
  }

  if (active.has(value)) {
    throw new TypeError('Canonical JSON does not allow circular references');
  }

  active.add(value);
  try {
    if (Array.isArray(value)) {
      return `[${value.map((item) => encode(item, active)).join(',')}]`;
    }

    if (value instanceof Map) {
      const entries: [string, unknown][] = [];
      for (const [key, item] of value) {
        if (typeof key !== 'string') {
          throw new TypeError('Canonical JSON Map keys must be strings');
        }
        entries.push([key, item]);
      }
      entries.sort(([left], [right]) => compareStrings(left, right));
      const encodedEntries = entries
        .map(
          ([key, item]) => `[${JSON.stringify(key)},${encode(item, active)}]`,
        )
        .join(',');
      return `{"${TYPE_TAG}":"Map","entries":[${encodedEntries}]}`;
    }

    if (value instanceof Set) {
      const encodedValues = [...value].map((item) => encode(item, active));
      encodedValues.sort(compareStrings);
      return `{"${TYPE_TAG}":"Set","values":[${encodedValues.join(',')}]}`;
    }

    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError('Canonical JSON only allows plain objects');
    }

    const symbols = Object.getOwnPropertySymbols(value);
    if (symbols.length > 0) {
      throw new TypeError('Canonical JSON does not allow symbol keys');
    }

    const record = value as Record<string, unknown>;
    if (Object.hasOwn(record, TYPE_TAG)) {
      throw new TypeError(
        `Canonical JSON objects cannot use the reserved key "${TYPE_TAG}"`,
      );
    }

    const keys = Object.keys(record).sort(compareStrings);
    const fields = keys.map((key) => {
      const descriptor = Object.getOwnPropertyDescriptor(record, key);
      if (descriptor === undefined || !Object.hasOwn(descriptor, 'value')) {
        throw new TypeError(
          'Canonical JSON does not allow accessor properties',
        );
      }
      return `${JSON.stringify(key)}:${encode(descriptor.value, active)}`;
    });
    return `{${fields.join(',')}}`;
  } finally {
    active.delete(value);
  }
}

/** Orders keys by UTF-16 code units so canonical output is insertion-order independent. */
function compareStrings(left: string, right: string): number {
  return compareCodeUnits(left, right);
}

/**
 * Compares strings by UTF-16 code units (never locale-sensitive).
 *
 * Use this — never `localeCompare` — for any ordering that can reach hashes,
 * prompts, transcripts, bundles, or leaderboards. `localeCompare` varies with
 * ICU/locale configuration, so identical state can hash differently across
 * machines. Reserve `localeCompare` for human-facing display strings only.
 */
export function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
