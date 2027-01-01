/** Remaining gap items: transplants and failed barn/storage consequences. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  FAILED_BARN_CAPACITY_LOSS_HEAD,
  failedStorageSpoilageFactor,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  raiseTransplants,
  useTransplantBatch,
} from '../../../src/farmbench/engine/transplants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

/** Failed barn asset paired with a funded opening state. */
function withFailedBarn(state = buildStartingState(catalog)) {
  const assets = [
    ...(state.extendedSystems?.infrastructure?.assets ?? []),
    {
      id: 'BARN-1',
      kind: 'barn' as const,
      conditionPct: 0,
      dueDay: 100,
      repairCostCents: 1000,
      failed: true,
      failedYearIndex: 0,
      failedDay: 1,
    },
  ];
  return {
    ...state,
    housings: [
      {
        id: 'H-BARN',
        kind: 'confinement' as const,
        capacityHead: 30,
        condition: 100,
      },
      ...(state.housings ?? []),
    ],
    extendedSystems: { ...state.extendedSystems, infrastructure: { assets } },
  };
}

// @lat: [[unit-engine#Engine unit tests#remaining gap items]]
describe('remaining gap items', () => {
  test('nursery transplants raise, mature and bank an establishment bonus', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const nursery = {
      ...base,
      fields: [
        {
          ...field,
          protectedStructure: {
            kind: 'nursery' as const,
            installedYearIndex: 0,
            installedDay: 1,
          },
        },
      ],
    };
    const raised = raiseTransplants(
      nursery,
      field.id,
      'pumpkin',
      100,
      nursery.clock,
    );
    expect(raised.ok).toBe(true);
    if (!raised.ok) throw new TypeError('raise failed');
    const batch = raised.batch;
    expect(batch).toBeDefined();
    if (batch === undefined) throw new TypeError('no batch');
    expect(raised.costCents).toBe(1200);
    expect(
      useTransplantBatch(raised.state, field.id, batch.id, nursery.clock).ok,
    ).toBe(false);
    const maturedClock = {
      ...nursery.clock,
      day: Math.min(365, nursery.clock.day + 30),
      yearIndex: nursery.clock.day + 30 > 365 ? 1 : nursery.clock.yearIndex,
    };
    const used = useTransplantBatch(
      raised.state,
      field.id,
      batch.id,
      maturedClock,
    );
    expect(used.ok).toBe(true);
    if (!used.ok) throw new TypeError('use failed');
    expect(used.state.fields[0]?.transplantBonusPct).toBe(0.02);
    expect(used.state.extendedSystems?.transplants?.batches ?? []).toHaveLength(
      0,
    );
  });

  test('transplants require a nursery or greenhouse', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const result = raiseTransplants(base, fieldId, 'potato', 10, base.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('TRANSPLANT_REQUIRES_NURSERY');
  });

  test('a failed barn reduces usable housing capacity', async () => {
    const run = await createRun({ seed: 'failed-barn' });
    const base = withFailedBarn(run.state);
    const session = createSession({ ...run, state: base });
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const blocked = await invokeTool(session, 'move_herd', {
      herdId: herd.id,
      housingId: 'H-BARN',
    });
    expect(blocked.code).toBe('HOUSING_FULL');
    const data = blocked.data as {
      capacityHead?: number;
      nominalCapacityHead?: number;
      failedBarns?: number;
    };
    expect(data.failedBarns).toBe(1);
    expect(data.capacityHead).toBe(30 - FAILED_BARN_CAPACITY_LOSS_HEAD);
    expect(data.nominalCapacityHead).toBe(30);
  });

  test('failed storage assets increase nightly grain shrink', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'L-GRAIN',
      productId: 'corn',
      quantity: 100_000,
      unit: 'bu',
      valueCents: 10_000_000,
      moisturePct: 12,
      storageStructureId: 'BIN-1',
    };
    const structures = [
      {
        id: 'BIN-1',
        name: 'Bin',
        capacity: 200_000,
        capacityUnit: 'bu',
        condition: 100,
        resaleValueCents: 1000,
      },
    ];
    const seeded = {
      ...base,
      clock: clockOn(base.clock.yearIndex, base.clock.day, 'night'),
      inventory: [lot],
      structures,
    };
    const market = createMarketSystem(catalog.grainHandling);
    const clean = runTick(seeded, [market], { seed: 'spoilage-clean' }, undefined, { allowPartialSystems: true });
    const damaged = runTick(
      {
        ...seeded,
        structures: structures.map((structure) => ({
          ...structure,
          infrastructureAssetId: 'BIN-FAILED',
        })),
        extendedSystems: {
          ...seeded.extendedSystems,
          infrastructure: {
            assets: [
              {
                id: 'BIN-FAILED',
                kind: 'grain_bin' as const,
                conditionPct: 0,
                dueDay: 100,
                repairCostCents: 1000,
                failed: true,
                failedYearIndex: 0,
                failedDay: 1,
              },
            ],
          },
        },
      },
      [market],
      { seed: 'spoilage-failed' },
    undefined, { allowPartialSystems: true });
    expect(failedStorageSpoilageFactor(seeded)).toBe(1);
    expect(failedStorageSpoilageFactor(damaged)).toBeGreaterThan(1);
    expect(failedStorageSpoilageFactor(damaged, 'BIN-1')).toBeGreaterThan(1);
    expect(damaged.inventory[0]?.quantity ?? 0).toBeLessThan(
      clean.inventory[0]?.quantity ?? 0,
    );
  });

  test('transplant tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'transplant-tools' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const rejected = await invokeTool(session, 'raise_transplants', {
      fieldId,
      cropId: 'pumpkin',
      cells: 10,
    });
    expect(rejected.code).toBe('TRANSPLANT_REQUIRES_NURSERY');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(raiseTransplants).not.toBeAny();
expectTypeOf(failedStorageSpoilageFactor).not.toBeAny();
