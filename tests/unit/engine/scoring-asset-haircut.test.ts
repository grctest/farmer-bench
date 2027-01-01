/** Deferred-upkeep debt haircuts machinery and structures in NAV. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assetDebtHaircutPct } from '../../../src/farmbench/engine/upkeep.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = financeToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing finance tool ${name}`);
  return entry.tool;
}

describe('asset-debt haircut reaches NAV', () => {
  test('a deferred upkeep item reduces the machinery and structures buckets', () => {
    const base = buildStartingState(catalog);
    const clean = computeNav(base);
    const deferred = {
      ...base,
      upkeep: {
        items: [
          {
            id: 'UP-NAV',
            kind: 'grease',
            category: 'machinery' as const,
            hours: 1,
            materialsCostCents: 0,
            debtPoints: 100,
            consequenceIfDeferred: 'rust',
            dueStartDay: 1,
            dueEndDay: 30,
            status: 'deferred' as const,
            deferredFromDay: 1,
            deferredFromYearIndex: 0,
          },
        ],
      },
    };
    const haircut = assetDebtHaircutPct(100);
    expect(haircut).toBe(0.1);
    const penalised = computeNav(deferred);
    expect(penalised.machinery).toBe(
      Math.round(clean.machinery * (1 - haircut)),
    );
    expect(penalised.structures).toBe(
      Math.round(clean.structures * (1 - haircut)),
    );
    expect(penalised.total).toBeLessThan(clean.total);
  });

  test('get_upkeep discloses the haircut and completion recovers the asset base', () => {
    const base = buildStartingState(catalog);
    const clean = computeNav(base);
    const deferred = {
      ...base,
      upkeep: {
        items: [
          {
            id: 'UP-NAV-2',
            kind: 'grease',
            category: 'machinery' as const,
            hours: 0,
            materialsCostCents: 0,
            debtPoints: 100,
            consequenceIfDeferred: 'rust',
            dueStartDay: 1,
            dueEndDay: 30,
            status: 'deferred' as const,
            deferredFromDay: 1,
            deferredFromYearIndex: 0,
          },
        ],
      },
    };
    const penalised = computeNav(deferred);
    const upkeep = tool('get_upkeep').invoke(deferred, {});
    expect(upkeep.code).toBe('OK');
    const view = upkeep.data as {
      debtPoints: number;
      assetHaircutPct: number;
    };
    expect(view.debtPoints).toBe(100);
    expect(view.assetHaircutPct).toBe(assetDebtHaircutPct(100));
    const completed = tool('complete_upkeep').invoke(deferred, {
      itemId: 'UP-NAV-2',
    });
    expect(completed.code).toBe('OK');
    const recovered = computeNav(completed.state);
    expect(recovered.machinery).toBe(clean.machinery);
    expect(recovered.structures).toBe(clean.structures);
    expect(recovered.total).toBeGreaterThan(penalised.total);
  });
});
