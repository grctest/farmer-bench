/** Encodes supported values as canonical JSON and hashes them for stable run identity. */
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import type { UnknownRecord } from 'type-fest';

const TYPE_TAG = '$farmbenchType';
const UTF8 = new TextEncoder();
/** Shared canonical version constant used across canonical calculations. */
export const CANONICAL_VERSION = 1;

/** Serializes supported state values with stable ordering and strict JSON semantics. */
export function canonicalStringify(value: unknown): string {
  return encode(value, new Set<object>());
}
/** Weak identity cache for canonical subtree strings (PF-14 incremental hashing). */
const CANONICAL_STRING_CACHE = new WeakMap<object, string>();
/** Canonical identity (hash) bytes skip persistent hash-exempt metadata. */
const CANONICAL_HASH_CACHE = new WeakMap<object, string>();

export class CanonicalCacheMutationError extends Error {
  readonly code: 'CANONICAL_CACHE_MUTATION';

  constructor() {
    super('cached canonical subtree changed since it was encoded');
    this.name = 'CanonicalCacheMutationError';
    this.code = 'CANONICAL_CACHE_MUTATION';
  }
}

export function isCacheVerificationEnabled(): boolean {
  return process.env['FARMBENCH_VERIFY_CACHE'] === '1';
}

/**
 * Serializes state with an identity-keyed subtree cache.
 *
 * The output is byte-identical to `canonicalStringify`, but unchanged child
 * objects are not serialized again when a new parent object references them.
 * Callers must treat cached objects as immutable, as the engine does.
 */
export function canonicalStringifyCached(value: unknown): string {
  return encode(
    value,
    new Set<object>(),
    CANONICAL_STRING_CACHE,
    isCacheVerificationEnabled(),
    false,
  );
}

/** Hashes one canonical JSON body under the versioned canonical format domain.
 *
 * The single place that builds the domain prefix, so every canonical digest
 * (cached or not) shares one formula.
 */
function hashCanonicalBody(body: string): string {
  return sha256HexUtf8(
    `farmbench-canonical-json-v${CANONICAL_VERSION}\0${body}`,
  );
}

// @lat: [[design-decisions#Design decisions#Determinism first]]
// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
// @lat: [[simulation#Simulation core#Determinism]]
/** Hashes canonical bytes with an explicit version domain to prevent cross-format reuse.
 *
 * Single-vendor SHA-256 (@noble/hashes, like the RNG's blake2b); the digest is
 * byte-identical to the former Bun.CryptoHasher computation.
 */
export function canonicalHash(value: unknown): string {
  return hashCanonicalBody(
    encode(value, new Set<object>(), undefined, false, true),
  );
}

/** Hashes canonical bytes with an identity-keyed subtree cache.
 *
 * The output stays byte-identical to `canonicalHash`; unchanged subtrees are
 * not re-serialized when a new state references them. Callers must treat
 * cached objects as immutable, as the engine does.
 *
 * Any caller that cannot prove the object graph stayed immutable must enable
 * `FARMBENCH_VERIFY_CACHE=1`: cache hits then re-encode against a fresh
 * serializer and throw `CanonicalCacheMutationError` on drift. Without the
 * flag, an in-place mutation of a previously hashed object returns the stale
 * digest by design. `facade.stateHash` always recomputes uncached.
 *
 * @intentional-unwired no production caller: `facade.stateHash` hashes the
 * uncached path. Kept for tests and benchmark comparisons only.
 */
export function canonicalHashCached(value: unknown): string {
  return hashCanonicalBody(
    encode(
      value,
      new Set<object>(),
      CANONICAL_HASH_CACHE,
      isCacheVerificationEnabled(),
      true,
    ),
  );
}

/**
 * Reserved metadata key for the serialized run-provenance seam. It stays in
 * persisted JSON (so a reloaded state keeps its labels) but is excluded from
 * canonical identity hashes so identical runs at different fidelity levels
 * still share one state hash.
 */
export const RUN_PROVENANCE_METADATA_KEY = '__farmbenchRunProvenance';

/** Non-enumerable metadata declared exempt from canonical identity. */
const HASH_EXEMPT_METADATA = new WeakMap<object, Set<PropertyKey>>();

/** Persistent metadata key names that stay out of canonical identity even
 * after a JSON round trip loses the per-object declaration. */
const PERSISTENT_HASH_EXEMPT_KEYS: Set<string> = new Set([
  RUN_PROVENANCE_METADATA_KEY,
]);

/** True when `key` on `target` was declared hash-exempt metadata. */
export function isHashExemptMetadata(
  target: object,
  key: PropertyKey,
): boolean {
  return (
    HASH_EXEMPT_METADATA.get(target)?.has(key) === true ||
    (typeof key === 'string' && PERSISTENT_HASH_EXEMPT_KEYS.has(key))
  );
}

/**
 * Defines metadata that canonical hashing deliberately ignores.
 * Purpose: run provenance and similar labels travel with an object without
 * entering its identity. Owner: core/canonical. Sync: every non-enumerable own
 * property must be declared here, or `encode` rejects it so an accidental
 * hidden data field cannot silently escape the hash. Pass `{persist: true}`
 * for a serialized label that must survive a JSON round trip (excluded from
 * canonical identity by its reserved key name).
 */
export function defineHashExemptMetadata(
  target: object,
  key: PropertyKey,
  value: unknown,
  options: { readonly persist?: boolean } = {},
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: options.persist === true,
    configurable: true,
    writable: false,
  });
  const keys = HASH_EXEMPT_METADATA.get(target) ?? new Set<PropertyKey>();
  keys.add(key);
  HASH_EXEMPT_METADATA.set(target, keys);
  if (options.persist === true && typeof key === 'string') {
    PERSISTENT_HASH_EXEMPT_KEYS.add(key);
  }
}

/** Hashes a UTF-8 string with SHA-256 and returns lowercase hex. */
export function sha256HexUtf8(value: string): string {
  return bytesToHex(sha256(UTF8.encode(value)));
}

/** Recursively encodes values while tracking the current recursion path for cycles. */
function encode(
  value: unknown,
  active: Set<object>,
  cache?: WeakMap<object, string>,
  verify = false,
  skipHashExempt = false,
): string {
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

  const cached = cache?.get(value);
  if (cached !== undefined) {
    if (verify) {
      const fresh = encode(
        value,
        new Set(active),
        new WeakMap<object, string>(),
        false,
        skipHashExempt,
      );
      if (fresh !== cached) throw new CanonicalCacheMutationError();
    }
    return cached;
  }

  active.add(value);
  try {
    let encoded: string;
    if (Array.isArray(value)) {
      const items: string[] = [];
      for (let index = 0; index < value.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(
          value,
          String(index),
        );
        if (descriptor === undefined) {
          throw new TypeError('Canonical JSON does not allow sparse arrays');
        }
        if (!Object.hasOwn(descriptor, 'value')) {
          throw new TypeError(
            'Canonical JSON does not allow accessor properties',
          );
        }
        items.push(
          encode(descriptor.value, active, cache, verify, skipHashExempt),
        );
      }
      encoded = `[${items.join(',')}]`;
    } else if (value instanceof Map) {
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
          ([key, item]) =>
            `[${JSON.stringify(key)},${encode(item, active, cache, verify, skipHashExempt)}]`,
        )
        .join(',');
      encoded = `{"${TYPE_TAG}":"Map","entries":[${encodedEntries}]}`;
    } else if (value instanceof Set) {
      const encodedValues = [...value].map((item) =>
        encode(item, active, cache, verify, skipHashExempt),
      );
      encodedValues.sort(compareStrings);
      encoded = `{"${TYPE_TAG}":"Set","values":[${encodedValues.join(',')}]}`;
    } else {
      const prototype = Object.getPrototypeOf(value);
      if (prototype !== Object.prototype && prototype !== null) {
        throw new TypeError('Canonical JSON only allows plain objects');
      }

      const symbols = Object.getOwnPropertySymbols(value);
      if (symbols.length > 0) {
        throw new TypeError('Canonical JSON does not allow symbol keys');
      }

      const record = value as UnknownRecord;
      if (Object.hasOwn(record, TYPE_TAG)) {
        throw new TypeError(
          `Canonical JSON objects cannot use the reserved key "${TYPE_TAG}"`,
        );
      }

      // A non-enumerable own property is invisible to `Object.keys`, so it
      // would silently escape the hash. Only metadata explicitly declared via
      // `defineHashExemptMetadata` may hide; anything else is a hard error.
      for (const key of Object.getOwnPropertyNames(record)) {
        const descriptor = Object.getOwnPropertyDescriptor(record, key);
        if (
          descriptor !== undefined &&
          !descriptor.enumerable &&
          !isHashExemptMetadata(record, key)
        ) {
          throw new TypeError(
            'Canonical JSON does not allow undeclared non-enumerable properties',
          );
        }
      }
      const keys = Object.keys(record)
        .filter((key) => !(skipHashExempt && isHashExemptMetadata(record, key)))
        .sort(compareStrings);
      const fields = keys.map((key) => {
        const descriptor = Object.getOwnPropertyDescriptor(record, key);
        if (descriptor === undefined || !Object.hasOwn(descriptor, 'value')) {
          throw new TypeError(
            'Canonical JSON does not allow accessor properties',
          );
        }
        return `${JSON.stringify(key)}:${encode(descriptor.value, active, cache, verify, skipHashExempt)}`;
      });
      encoded = `{${fields.join(',')}}`;
    }
    cache?.set(value, encoded);
    return encoded;
  } finally {
    active.delete(value);
  }
}

/** Orders keys by UTF-16 code units so canonical output is insertion-order independent. */
function compareStrings(left: string, right: string): number {
  return compareCodeUnits(left, right);
}

// @lat: [[design-decisions#Design decisions#Hash order]]
/**
 * Compares strings by UTF-16 code units (never locale-sensitive). Use this — never
 * `localeCompare` — for any ordering that can reach hashes, prompts, transcripts,
 * bundles, or leaderboards; reserve `localeCompare` for human-facing display only.
 */
export function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
