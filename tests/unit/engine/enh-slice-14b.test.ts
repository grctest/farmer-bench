/**
 * Batch slice 14b: structure housing/storm seams, infrastructure failure
 * promotion and cumulative damage stamps, perennial view hints and status
 * pricing, and the structure-sale book basis.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  addInfrastructureAsset,
  applyFloodAssetExposure,
  applyMachineStormDamage,
  applyStructureWeatherDamage,
  barnCapacityLossHead,
  protectAssetsFromFlood,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  establishBlock,
  perennialBlockView,
  pruneBlock,
  thinFruit,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-14b]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fundedBase(): FarmState {
  const state = base();
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function structureOf(state: FarmState, id: string) {
  const structure = state.structures.find((candidate) => candidate.id === id);
  if (structure === undefined) throw new TypeError(`missing structure ${id}`);
  return structure;
}

function withStructureCondition(
  state: FarmState,
  id: string,
  condition: number,
): FarmState {
  return {
    ...state,
    structures: state.structures.map((structure) =>
      structure.id === id ? { ...structure, condition } : structure,
    ),
  };
}

function assetOf(state: FarmState, id: string) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === id,
  );
  if (asset === undefined) throw new TypeError(`missing asset ${id}`);
  return asset;
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function establish(
  state: FarmState,
  cropId: 'apple' | 'strawberry',
  clock = state.clock,
): FarmState {
  const result = establishBlock(state, FIELD, cropId, 'open_center', clock);
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

describe('structure housing and storm seams', () => {
  test('a failed machine shed never removes livestock housing capacity', () => {
    const state = base();
    expect(structureOf(state, 'machine_shed')).toBeDefined();
    expect(barnCapacityLossHead(state)).toBe(0);
    expect(
      barnCapacityLossHead(withStructureCondition(state, 'machine_shed', 0)),
    ).toBe(0);
    expect(barnCapacityLossHead(withStructureCondition(state, 'barn', 0))).toBe(
      1,
    );
  });

  test('a laid-up machine is spared only while its shed still stands', () => {
    const openingMachine = base().machinery.machines.find(
      (machine) => machine.condition > 0,
    );
    if (openingMachine === undefined) throw new TypeError('no machine');
    const machineId: string = openingMachine.machineId;
    const layUp = (state: FarmState): FarmState => ({
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === machineId
            ? {
                ...machine,
                laidUp: true,
                layUpStructureId: 'machine_shed',
                layUpYearIndex: state.clock.yearIndex,
              }
            : machine,
        ),
      },
    });
    const sheltered = layUp(base());
    const spared = applyMachineStormDamage(sheltered, {
      eventId: 'winter_storm',
      severity: 1,
      clock: sheltered.clock,
    });
    const before = sheltered.machinery.machines.find(
      (machine) => machine.machineId === machineId,
    );
    expect(
      spared.machinery.machines.find(
        (machine) => machine.machineId === machineId,
      ),
    ).toEqual(before);

    const exposed = layUp(withStructureCondition(base(), 'machine_shed', 0));
    const damaged = applyMachineStormDamage(exposed, {
      eventId: 'winter_storm',
      severity: 1,
      clock: exposed.clock,
    });
    const after = damaged.machinery.machines.find(
      (machine) => machine.machineId === machineId,
    );
    expect(after?.condition).toBeLessThan(before?.condition ?? 0);
  });

  test('storm damage preserves paid flood protection until the flood consumes it', () => {
    const state = base();
    const protectedState = protectAssetsFromFlood(state, ['barn']).state;
    const stormed = applyStructureWeatherDamage(protectedState, {
      eventId: 'hail',
      severity: 1,
      structureIds: ['barn'],
      clock: protectedState.clock,
    }).state;
    expect(structureOf(stormed, 'barn').floodProtected).toBe(true);
    const flooded = applyFloodAssetExposure(
      stormed,
      stormed.clock,
      1,
      'EV-FLOOD-STORM',
    );
    expect(flooded.damagedIds).not.toContain('barn');
    expect(structureOf(flooded.state, 'barn').floodProtected).toBeUndefined();
  });

  test('repeated storms accumulate the recorded structure damage', () => {
    const state = withStructureCondition(base(), 'barn', 100);
    const first = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      structureIds: ['barn'],
      clock: state.clock,
    }).state;
    expect(structureOf(first, 'barn').stormDamagePct).toBe(40);
    const second = applyStructureWeatherDamage(first, {
      eventId: 'derecho',
      severity: 1,
      structureIds: ['barn'],
      clock: state.clock,
    }).state;
    expect(structureOf(second, 'barn').stormDamagePct).toBe(80);
    expect(structureOf(second, 'barn').condition).toBe(20);
  });
});

describe('infrastructure failure promotion', () => {
  test('weather damage promotes an asset to failed at the published threshold', () => {
    const low = addInfrastructureAsset(base(), {
      id: 'IF-PUMP',
      kind: 'pump',
      fieldId: FIELD,
      conditionPct: 30,
      repairCostCents: 1_000,
    });
    const stormed = applyStructureWeatherDamage(low, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['IF-PUMP'],
      clock: low.clock,
    }).state;
    const failed = assetOf(stormed, 'IF-PUMP');
    expect(failed.conditionPct).toBe(0);
    expect(failed.failed).toBe(true);
    expect(failed.failedYearIndex).toBe(low.clock.yearIndex);
    expect(failed.failedDay).toBe(low.clock.day);

    const flooded = applyFloodAssetExposure(low, low.clock, 1, 'EV-FLOOD-FAIL');
    expect(assetOf(flooded.state, 'IF-PUMP').failed).toBe(true);
  });

  test('damage above the threshold leaves the asset serviceable', () => {
    const healthy = addInfrastructureAsset(base(), {
      id: 'IF-PUMP',
      kind: 'pump',
      fieldId: FIELD,
      conditionPct: 100,
      repairCostCents: 1_000,
    });
    const stormed = applyStructureWeatherDamage(healthy, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['IF-PUMP'],
      clock: healthy.clock,
    }).state;
    expect(assetOf(stormed, 'IF-PUMP').conditionPct).toBe(60);
    expect(assetOf(stormed, 'IF-PUMP').failed).not.toBe(true);
  });
});

describe('perennial block hints and status pricing', () => {
  test('a juvenile block is told to wait instead of harvesting', () => {
    const established = establish(fundedBase(), 'apple');
    const pruned = pruneBlock(established, FIELD, established.clock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    const thinClock = { ...pruned.state.clock, day: 120 };
    const thinned = thinFruit(pruned.state, FIELD, 65, thinClock);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    const view = perennialBlockView(thinned.state, fieldOf(thinned.state));
    expect(view?.yearsToBearing).toBe(3);
    expect(view?.nextTool).toBe('end_day');
    expect(view?.nextHarvestYearIndex).toBe(3);
  });

  test('a bearing strawberry block still points at harvest', () => {
    const established = establish(fundedBase(), 'strawberry');
    const pruned = pruneBlock(established, FIELD, established.clock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');
    const thinClock = { ...pruned.state.clock, day: 120 };
    const thinned = thinFruit(pruned.state, FIELD, 75, thinClock);
    expect(thinned.ok).toBe(true);
    if (!thinned.ok) throw new TypeError('thin failed');
    const view = perennialBlockView(
      {
        ...thinned.state,
        clock: { ...thinned.state.clock, day: thinClock.day + 1 },
      },
      fieldOf(thinned.state),
    );
    expect(view?.yearsToBearing).toBe(0);
    expect(view?.nextTool).toBe('harvest_perennial_block');
    expect(view?.nextHarvestYearIndex).toBe(0);
  });

  test('status separates salvage value from undepreciated establishment cost', () => {
    const state = establish(fundedBase(), 'apple');
    const statusTool = findTool('get_perennial_status');
    if (statusTool === undefined) throw new TypeError('missing status tool');
    const status = statusTool;
    const readBlock = (
      candidate: FarmState,
    ): Record<string, number | string | null | undefined> => {
      const result = status.invoke(candidate, {});
      const blocks = (
        result.data as { blocks: readonly Record<string, unknown>[] }
      ).blocks;
      const block = blocks.find((entry) => entry['fieldId'] === FIELD);
      if (block === undefined) throw new TypeError('missing block row');
      return block as Record<string, number | string | null | undefined>;
    };
    const before = readBlock(state);
    const realizable = before['realizableValueCents'] as number;
    const establishment = before['establishmentCostCents'] as number;
    const salvage = before['salvageValueCents'] as number;
    expect(before['realizableValueMinusEstablishmentCostCents']).toBe(
      realizable - establishment,
    );
    expect(before['realizableMinusSalvageCents']).toBe(realizable - salvage);
    expect(before['paybackBeyondHorizon']).toBeTruthy();
    expect(String(before['warning'])).toContain(
      `${String(realizable - establishment)} cents`,
    );

    const worn: FarmState = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === `PERENNIAL-${FIELD}`
          ? { ...structure, resaleValueCents: 1 }
          : structure,
      ),
    };
    const after = readBlock(worn);
    expect(after['realizableValueMinusEstablishmentCostCents']).toBe(
      before['realizableValueMinusEstablishmentCostCents'],
    );
    expect(after['realizableMinusSalvageCents']).not.toBe(
      before['realizableMinusSalvageCents'],
    );
  });

  test('a bearing strawberry block carries no payback warning', () => {
    const state = establish(fundedBase(), 'strawberry');
    const statusTool = findTool('get_perennial_status');
    if (statusTool === undefined) throw new TypeError('missing status tool');
    const blocks = (
      statusTool.invoke(state, {}).data as {
        blocks: readonly Record<string, unknown>[];
      }
    ).blocks;
    const block = blocks.find((entry) => entry['fieldId'] === FIELD);
    expect(block?.['paybackBeyondHorizon']).toBe(false);
    expect(block?.['warning']).toBeUndefined();
  });

  test('a strawberry block carries the provisional disclosure', () => {
    const state = establish(fundedBase(), 'strawberry');
    const view = perennialBlockView(state, fieldOf(state));
    expect(view?.provisional).toBe(true);
    expect(view?.provisionalHaircutPct).toBeGreaterThan(0);
    expect(view?.provisionalConstantId).toBe(
      'perennial-fast-bearing-yield-price',
    );
    expect(view?.provisionalLimitation).toContain('provisional');
  });
});

describe('structure sale book basis', () => {
  test('an opening structure retires its booked book value instead of realizing income', () => {
    const state = base();
    const stale: FarmState = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === 'barn'
          ? {
              ...structure,
              resaleValueCents: 1,
              fullResaleValueCents: 2_500_000,
            }
          : structure,
      ),
    };
    const sell = findTool('sell_structure');
    if (sell === undefined) throw new TypeError('missing sell tool');
    const structuresBefore = accountBalanceCents(stale.ledger, 'structures');
    const result = sell.invoke(stale, { structureId: 'barn' });
    expect(result.code).toBe('OK');
    const data = result.data as {
      bookValueCents: number;
      grossCents: number;
      gainCents: number;
      lossCents: number;
      proceedsCents: number;
    };
    expect(data.grossCents).toBeGreaterThan(1_000_000);
    // The opening balance books the barn's condition-scaled carrying value, so
    // the sale retires that book value and books the commission + transport as
    // a loss instead of inflating `other_income`.
    expect(data.bookValueCents).toBe(1_750_000);
    expect(data.gainCents).toBe(0);
    expect(data.lossCents).toBe(data.bookValueCents - data.proceedsCents);
    expect(accountBalanceCents(result.state.ledger, 'structures')).toBe(
      structuresBefore - 1_750_000,
    );
  });
});
