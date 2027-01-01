/** `v6.upkeep` reports the real upkeep ledger status rather than a synthetic flag. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { UpkeepItem } from '../../../src/farmbench/engine/upkeep.ts';

const catalog = await loadCatalogBundle();

function row(
  id: string,
  status: UpkeepItem['status'],
  materialsCostCents: number,
  debtPoints: number,
): UpkeepItem {
  return {
    id,
    kind: 'grease',
    category: 'machinery',
    hours: 1,
    materialsCostCents,
    debtPoints,
    consequenceIfDeferred: 'breakdown',
    dueStartDay: 1,
    dueEndDay: 30,
    status,
    ...(status === 'deferred'
      ? { deferredFromDay: 1, deferredFromYearIndex: 0 }
      : {}),
  };
}

describe('v6 upkeep observation', () => {
  test('counts real statuses and sums deferred materials cost', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      upkeep: {
        items: [
          row('UP-DUE', 'due', 500, 2),
          row('UP-DEF', 'deferred', 1_000, 5),
          row('UP-DONE', 'done', 700, 0),
        ],
      },
    };
    const upkeep = buildObservation(state).v6?.upkeep;
    expect(upkeep).toMatchObject({
      itemCount: 3,
      dueCount: 1,
      deferredCount: 1,
      debtProxyCents: 1_000,
      debtPoints: 5,
    });
    expect(upkeep?.deferredItems.map((item) => item.id)).toEqual(['UP-DEF']);
  });
});
