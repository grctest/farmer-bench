/** Regression: `buy_livestock` writes plain EPD values, never catalog identity.
 *
 * The purchase copies reference-animal EPDs onto genetics records. A shallow
 * copy used to carry catalog-shaped content into state, so the commit guard
 * rejected the whole call with `INVARIANT_VIOLATION`. The writer now detaches
 * the values at its boundary and the session state stays self-contained.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  assertNoCatalogReferences,
  sharedCatalogReferences,
} from '../../src/farmbench/engine/state/catalog-reference.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[state-seams#Catalog references]]
describe('buy_livestock catalog detachment', () => {
  test('a dairy purchase commits state that passes assertNoCatalogReferences', async () => {
    const run = await createRun({ seed: 'buy-livestock-catalog-detach' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'dairy_cow',
      head: 10,
    });
    expect(bought.code).toBe('OK');
    expect(
      sharedCatalogReferences(session.run.state, session.run.catalog),
    ).toEqual([]);
    expect(() =>
      assertNoCatalogReferences(session.run.state, session.run.catalog),
    ).not.toThrow();
    const records = session.run.state.genetics?.records ?? [];
    expect(records.length).toBeGreaterThan(0);
    expect(records[0]?.epds?.['milk_lb']).toBe(900);
  });
});
