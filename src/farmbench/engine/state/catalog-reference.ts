/** Proves that persisted farm state holds catalog identity without embedding catalog objects. */
import { canonicalHash, isHashExemptMetadata } from '../../core/canonical.ts';

// @lat: [[state-seams#State seams#Catalog references]]
/** Returns every object reachable from a value, excluding primitives. */
export function collectObjectReferences(value: unknown): Set<object> {
  const seen = new Set<object>();
  const visit = (current: unknown): void => {
    if (current === null || typeof current !== 'object') return;
    if (seen.has(current)) return;
    seen.add(current);
    if (Array.isArray(current)) {
      for (const item of current) visit(item);
      return;
    }
    if (current instanceof Map) {
      for (const [key, item] of current) {
        visit(key);
        visit(item);
      }
      return;
    }
    if (current instanceof Set) {
      for (const item of current) visit(item);
      return;
    }
    for (const item of Object.values(current as Record<string, unknown>)) {
      visit(item);
    }
  };
  visit(value);
  return seen;
}

/** Object graph and row fingerprints of one catalog bundle. */
interface CatalogGraph {
  readonly objects: ReadonlySet<object>;
  readonly fingerprints: ReadonlySet<string>;
  readonly contentHashes: ReadonlySet<string>;
}

const EMPTY_CATALOG_GRAPH: CatalogGraph = {
  objects: new Set<object>(),
  fingerprints: new Set<string>(),
  contentHashes: new Set<string>(),
};
const CATALOG_GRAPHS = new WeakMap<object, CatalogGraph>();

/**
 * Content markers for clones produced by `detachCatalogReferences`.
 *
 * The exact-instance `WeakSet` only survives while the clone keeps its object
 * identity; a snapshot write and reload rebuilds every object, so the same
 * values would be re-flagged as catalog content. Recording the *content*
 * (row fingerprint and canonical content hash) of every detached clone scoped
 * to the catalog that produced it makes the exemption survive JSON round
 * trips and `structuredClone` while staying narrow: a catalog object is still
 * rejected by identity before any marker is consulted, and equal content
 * detached under a different catalog does not exempt anything.
 */
interface DetachedMarkers {
  readonly fingerprints: Set<string>;
  readonly contentHashes: Set<string>;
}

const DETACHED_MARKERS = new WeakMap<object, DetachedMarkers>();
const DETACHED_MARKERS_BY_CATALOG_HASH = new Map<string, DetachedMarkers>();

function emptyDetachedMarkers(): DetachedMarkers {
  return { fingerprints: new Set(), contentHashes: new Set() };
}

/** Stable catalog key: the bundle content hash when present, else the object. */
function catalogHashOf(catalog: unknown): string | undefined {
  if (catalog === null || typeof catalog !== 'object') return undefined;
  const hash = (catalog as { readonly hash?: unknown }).hash;
  return typeof hash === 'string' && hash.length > 0 ? hash : undefined;
}

function detachedMarkers(catalog: unknown): DetachedMarkers | undefined {
  if (catalog === null || typeof catalog !== 'object') return undefined;
  const hash = catalogHashOf(catalog);
  if (hash !== undefined) return DETACHED_MARKERS_BY_CATALOG_HASH.get(hash);
  return DETACHED_MARKERS.get(catalog);
}

function ensureDetachedMarkers(catalog: unknown): DetachedMarkers | undefined {
  if (catalog === null || typeof catalog !== 'object') return undefined;
  const hash = catalogHashOf(catalog);
  if (hash !== undefined) {
    const existing = DETACHED_MARKERS_BY_CATALOG_HASH.get(hash);
    if (existing !== undefined) return existing;
    const created = emptyDetachedMarkers();
    DETACHED_MARKERS_BY_CATALOG_HASH.set(hash, created);
    return created;
  }
  const existing = DETACHED_MARKERS.get(catalog);
  if (existing !== undefined) return existing;
  const created = emptyDetachedMarkers();
  DETACHED_MARKERS.set(catalog, created);
  return created;
}

/**
 * Objects produced by `detachCatalogReferences` that are still checked by
 * exact identity. Content markers above cover reloaded clones; this covers
 * detached objects whose content the row heuristics cannot index.
 */
const DETACHED_OBJECTS = new WeakSet<object>();

function scalarFingerprint(item: unknown): string {
  if (item === null) return 'null';
  if (typeof item === 'object') {
    return Array.isArray(item) ? '@array' : '@object';
  }
  return `${typeof item}:${String(item)}`;
}

function rowFingerprint(value: object): string | undefined {
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length < 3 || typeof record['id'] !== 'string') return undefined;
  const sorted = [...keys].sort();
  const scalars = sorted.map(
    (key) => `${key}:${scalarFingerprint(record[key])}`,
  );
  return `${sorted.join(',')}::${scalars.join(',')}`;
}

/**
 * Canonical content hash of a scalar-only catalog row, or undefined when the
 * value is not a plain object, has no keys, or nests further objects. Catches
 * structural clones the shape fingerprint misses (fewer than three keys or a
 * non-string id); nested catalog objects are covered through their own leaves.
 */
function rowContentHash(value: object): string | undefined {
  if (Array.isArray(value) || value instanceof Map || value instanceof Set) {
    return undefined;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return undefined;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length === 0) return undefined;
  for (const key of keys) {
    const item = record[key];
    if (item !== null && typeof item === 'object') return undefined;
  }
  try {
    return canonicalHash(value);
  } catch {
    return undefined;
  }
}

/** True when a value matches catalog content by fingerprint or content hash. */
function matchesCatalogValue(value: object, graph: CatalogGraph): boolean {
  const fingerprint = rowFingerprint(value);
  if (fingerprint !== undefined && graph.fingerprints.has(fingerprint)) {
    return true;
  }
  if (graph.contentHashes.size === 0) return false;
  const contentHash = rowContentHash(value);
  return contentHash !== undefined && graph.contentHashes.has(contentHash);
}

/** True when a value's content was produced by an earlier detach. */
function isMarkedDetached(value: object, markers: DetachedMarkers): boolean {
  const fingerprint = rowFingerprint(value);
  if (fingerprint !== undefined && markers.fingerprints.has(fingerprint)) {
    return true;
  }
  const contentHash = rowContentHash(value);
  return contentHash !== undefined && markers.contentHashes.has(contentHash);
}

function isCatalogObject(
  value: object,
  graph: CatalogGraph,
  markers: DetachedMarkers | undefined,
): boolean {
  if (DETACHED_OBJECTS.has(value)) return false;
  // Identity is the ground truth: a live catalog alias fails even when equal
  // content was detached elsewhere.
  if (graph.objects.has(value)) return true;
  if (markers !== undefined && isMarkedDetached(value, markers)) return false;
  return matchesCatalogValue(value, graph);
}

/** Returns the cached object graph of a catalog bundle. */
function catalogGraph(catalog: unknown): CatalogGraph {
  if (catalog === null || typeof catalog !== 'object') {
    return EMPTY_CATALOG_GRAPH;
  }
  const cached = CATALOG_GRAPHS.get(catalog);
  if (cached !== undefined) return cached;
  const objects = collectObjectReferences(catalog);
  const fingerprints = new Set<string>();
  const contentHashes = new Set<string>();
  for (const object of objects) {
    const fingerprint = rowFingerprint(object);
    if (fingerprint !== undefined) fingerprints.add(fingerprint);
    const contentHash = rowContentHash(object);
    if (contentHash !== undefined) contentHashes.add(contentHash);
  }
  const graph: CatalogGraph = { objects, fingerprints, contentHashes };
  CATALOG_GRAPHS.set(catalog, graph);
  return graph;
}

/** Lists catalog objects that are shared by reference with the farm state. */
export function sharedCatalogReferences(
  state: unknown,
  catalog: unknown,
): object[] {
  const graph = catalogGraph(catalog);
  const markers = detachedMarkers(catalog);
  const stateObjects = collectObjectReferences(state);
  return [...stateObjects].filter((object) =>
    isCatalogObject(object, graph, markers),
  );
}

/** Rejects state that embeds catalog records instead of referencing their IDs. */
export function assertNoCatalogReferences(
  state: unknown,
  catalog: unknown,
): void {
  const shared = sharedCatalogReferences(state, catalog);
  if (shared.length > 0) {
    throw new TypeError(
      `farm state embeds ${shared.length} catalog object reference(s)`,
    );
  }
}

/**
 * Replaces catalog-owned objects held by reference inside a state with detached
 * clones. Productive systems (notably events) build records from catalog
 * definitions; cloning those leaves at the commit boundary keeps canonical
 * state self-contained without changing any canonical bytes.
 */
export function detachCatalogReferences<T>(state: T, catalog: unknown): T {
  const graph = catalogGraph(catalog);
  if (graph.objects.size === 0) return state;
  const markers = ensureDetachedMarkers(catalog);
  const detach = (value: unknown): unknown => {
    if (value === null || typeof value !== 'object') return value;
    if (isCatalogObject(value, graph, markers)) {
      const clone = structuredClone(value);
      for (const object of collectObjectReferences(clone)) {
        DETACHED_OBJECTS.add(object);
        if (markers === undefined || !matchesCatalogValue(object, graph)) {
          continue;
        }
        const fingerprint = rowFingerprint(object);
        if (fingerprint !== undefined) markers.fingerprints.add(fingerprint);
        const contentHash = rowContentHash(object);
        if (contentHash !== undefined) {
          markers.contentHashes.add(contentHash);
        }
      }
      return clone;
    }
    if (Array.isArray(value)) {
      let changed = false;
      const items = value.map((item) => {
        const detached = detach(item);
        if (detached !== item) changed = true;
        return detached;
      });
      return changed ? items : value;
    }
    if (value instanceof Map) {
      let changed = false;
      const entries: [unknown, unknown][] = [];
      for (const [key, item] of value) {
        const detachedKey = detach(key);
        const detached = detach(item);
        if (detachedKey !== key || detached !== item) changed = true;
        entries.push([detachedKey, detached]);
      }
      return changed ? new Map(entries) : value;
    }
    if (value instanceof Set) {
      let changed = false;
      const items = new Set<unknown>();
      for (const item of value) {
        const detached = detach(item);
        if (detached !== item) changed = true;
        items.add(detached);
      }
      return changed ? items : value;
    }
    const record = value as Record<string, unknown>;
    let changed = false;
    const result: Record<string, unknown> = { ...record };
    for (const key of Object.keys(record)) {
      const detached = detach(record[key]);
      if (detached !== record[key]) {
        result[key] = detached;
        changed = true;
      }
    }
    if (!changed) return value;
    for (const key of Object.getOwnPropertyNames(record)) {
      const descriptor = Object.getOwnPropertyDescriptor(record, key);
      // Declared hash-exempt metadata belongs to the original object only;
      // copying it to a fresh object would make it undeclared hidden state
      // (and canonical hashing rejects that).
      if (
        descriptor !== undefined &&
        !descriptor.enumerable &&
        !isHashExemptMetadata(record, key)
      ) {
        Object.defineProperty(result, key, descriptor);
      }
    }
    return result;
  };
  return detach(state) as T;
}
