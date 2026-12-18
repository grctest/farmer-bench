/** Regression: detached catalog clones stay detached across persistence reloads.
 *
 * Detach marking used to be an in-memory `WeakSet` keyed by exact object
 * identity, so a snapshot write plus JSON parse rebuilt the clones and the
 * content-hash backstop re-flagged them (`farm state embeds N catalog object
 * reference(s)`). The markers now record detached *content* scoped to the
 * catalog, so a reload stays clean while a genuine catalog alias still fails.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  assertNoCatalogReferences,
  detachCatalogReferences,
  sharedCatalogReferences,
} from '../../../src/farmbench/engine/state/catalog-reference.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function reload<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// @lat: [[state-seams#Catalog references]]
describe('catalog-reference detachment durability', () => {
  test('a detached clone is not re-flagged after a JSON reload', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const bundle = { crops: [row] };
    const detached = detachCatalogReferences({ crop: row }, bundle);
    expect(sharedCatalogReferences(detached, bundle)).toEqual([]);
    const reloaded = reload(detached);
    expect(sharedCatalogReferences(reloaded, bundle)).toEqual([]);
    expect(() => assertNoCatalogReferences(reloaded, bundle)).not.toThrow();
  });

  test('a detached clone is not re-flagged after a structured clone', () => {
    const row = {
      id: 'C-1',
      name: 'corn',
      nested: { id: 'N-1', a: 1, b: 2 },
    };
    const bundle = { crops: [row] };
    const detached = detachCatalogReferences({ crop: row }, bundle);
    expect(sharedCatalogReferences(structuredClone(detached), bundle)).toEqual(
      [],
    );
  });

  test('a genuinely embedded catalog object still fails after a detach', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const bundle = { crops: [row] };
    detachCatalogReferences({ crop: row }, bundle);
    expect(() => assertNoCatalogReferences({ crop: row }, bundle)).toThrow(
      /farm state embeds/,
    );
  });

  test('detached content is scoped to the catalog that produced it', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const first = { hash: 'catalog-a', crops: [row] };
    detachCatalogReferences({ crop: row }, first);
    const second = { hash: 'catalog-b', crops: [{ ...row }] };
    expect(sharedCatalogReferences({ crop: reload(row) }, second)).toHaveLength(
      1,
    );
  });

  test('markers follow a reload of the same catalog hash', () => {
    const row = { id: 'C-1', name: 'corn', baseYield: 180 };
    const first = { hash: 'catalog-v1', crops: [row] };
    detachCatalogReferences({ crop: row }, first);
    const freshBundle = { hash: 'catalog-v1', crops: [structuredClone(row)] };
    expect(sharedCatalogReferences({ crop: reload(row) }, freshBundle)).toEqual(
      [],
    );
  });

  test('a live run stays clean after a JSON reload', async () => {
    const run = await createRun({ seed: 'catalog-detach-reload' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'dairy_cow',
      head: 10,
    });
    expect(bought.code).toBe('OK');
    expect(
      sharedCatalogReferences(session.run.state, session.run.catalog),
    ).toEqual([]);
    const reloaded = reload(session.run.state);
    expect(sharedCatalogReferences(reloaded, session.run.catalog)).toEqual([]);
    expect(() =>
      assertNoCatalogReferences(reloaded, session.run.catalog),
    ).not.toThrow();
  });
});
