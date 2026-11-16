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

/** Lists catalog objects that are shared by reference with the farm state. */
export function sharedCatalogReferences(
  state: unknown,
  catalog: unknown,
): object[] {
  const catalogObjects = collectObjectReferences(catalog);
  const stateObjects = collectObjectReferences(state);
  return [...stateObjects].filter((object) => catalogObjects.has(object));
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
