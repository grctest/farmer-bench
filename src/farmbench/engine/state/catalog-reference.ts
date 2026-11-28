/** Proves that persisted farm state holds catalog identity without embedding catalog objects. */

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

const EMPTY_OBJECT_SET: ReadonlySet<object> = new Set<object>();
const CATALOG_OBJECT_SETS = new WeakMap<object, ReadonlySet<object>>();
const CATALOG_ROW_FINGERPRINTS = new Set<string>();

function rowFingerprint(value: object): string | undefined {
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length < 3 || typeof record['id'] !== 'string') return undefined;
  const sorted = [...keys].sort();
  const scalars = sorted.map((key) => {
    const item = record[key];
    return `${key}:${item !== null && typeof item === 'object' ? '@' : String(item)}`;
  });
  return `${sorted.join(',')}::${scalars.join(',')}`;
}

function isCatalogObject(value: object, shared: ReadonlySet<object>): boolean {
  if (shared.has(value)) return true;
  const fingerprint = rowFingerprint(value);
  return fingerprint !== undefined && CATALOG_ROW_FINGERPRINTS.has(fingerprint);
}

/** Returns the cached object graph of a catalog bundle. */
function catalogObjectSet(catalog: unknown): ReadonlySet<object> {
  if (catalog === null || typeof catalog !== 'object') return EMPTY_OBJECT_SET;
  const cached = CATALOG_OBJECT_SETS.get(catalog);
  if (cached !== undefined) return cached;
  const collected = collectObjectReferences(catalog);
  for (const object of collected) {
    const fingerprint = rowFingerprint(object);
    if (fingerprint !== undefined) CATALOG_ROW_FINGERPRINTS.add(fingerprint);
  }
  CATALOG_OBJECT_SETS.set(catalog, collected);
  return collected;
}

/** Lists catalog objects that are shared by reference with the farm state. */
export function sharedCatalogReferences(
  state: unknown,
  catalog: unknown,
): object[] {
  const catalogObjects = catalogObjectSet(catalog);
  const stateObjects = collectObjectReferences(state);
  return [...stateObjects].filter((object) =>
    isCatalogObject(object, catalogObjects),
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
  const shared = catalogObjectSet(catalog);
  if (shared.size === 0) return state;
  const detach = (value: unknown): unknown => {
    if (value === null || typeof value !== 'object') return value;
    if (isCatalogObject(value, shared)) return structuredClone(value);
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
      if (descriptor !== undefined && !descriptor.enumerable) {
        Object.defineProperty(result, key, descriptor);
      }
    }
    return result;
  };
  return detach(state) as T;
}
