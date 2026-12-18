/** Regression: `manage_livestock action: breed` banks plain EPD values.
 *
 * Breeding with a catalog sire appends a genetics record carrying the sire's
 * EPDs. Storing `catalogSire.epds` by identity tripped the commit guard with
 * `INVARIANT_VIOLATION: farm state embeds 1 catalog object reference(s)`. The
 * writer now detaches the catalog leaves at its boundary.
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

// @lat: [[livestock#Herds]]
// @lat: [[state-seams#Catalog references]]
describe('manage_livestock breed catalog detachment', () => {
  test('breeding with a catalog sire commits state that passes assertNoCatalogReferences', async () => {
    const run = await createRun({ seed: 'breed-catalog-sire' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'dairy_cow',
      head: 10,
    });
    expect(bought.code).toBe('OK');
    const herdId = session.run.state.livestock.find(
      (herd) => herd.speciesId === 'dairy_cow',
    )?.id;
    if (herdId === undefined) throw new Error('missing dairy herd');

    const bred = await invokeTool(session, 'manage_livestock', {
      action: 'breed',
      herdId,
      sireId: 'sire-dairy-001',
    });
    expect(bred.code).toBe('OK');
    expect(
      sharedCatalogReferences(session.run.state, session.run.catalog),
    ).toEqual([]);
    expect(() =>
      assertNoCatalogReferences(session.run.state, session.run.catalog),
    ).not.toThrow();

    const sire = (session.run.state.genetics?.records ?? []).find(
      (record) => record.id === 'sire-dairy-001',
    );
    expect(sire?.epds?.['milk_lb']).toBeGreaterThan(0);

    const reloaded = JSON.parse(JSON.stringify(session.run.state));
    expect(sharedCatalogReferences(reloaded, session.run.catalog)).toEqual([]);
  });
});
