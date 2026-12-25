/** W4 tool wiring regressions for storage, elevator and queue helpers. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w4-storage-tools]]
const catalog = await loadCatalogBundle();

function grainLot(
  overrides: Partial<{
    readonly id: string;
    readonly moisturePct: number;
    readonly storageStructureId: string;
    readonly quantity: number;
  }> = {},
) {
  return {
    id: overrides.id ?? 'W4-LOT',
    productId: 'corn',
    quantity: overrides.quantity ?? 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    ...(overrides.moisturePct === undefined
      ? {}
      : { moisturePct: overrides.moisturePct }),
    ...(overrides.storageStructureId === undefined
      ? {}
      : { storageStructureId: overrides.storageStructureId }),
  };
}

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function rows(value: unknown): readonly Record<string, unknown>[] {
  return value as readonly Record<string, unknown>[];
}

describe('D-03/D-08: storage status read publishes mycotoxin risk', () => {
  test('a warm wet lot is published as heating with sample-grade suspicion', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 150 },
      inventory: [
        {
          ...grainLot({ moisturePct: 22 }),
          wetHoldingHours: 60,
          wetHoldingLimitHours: 48,
        },
      ],
    };
    const result = invoke('get_storage_status', state, {
      lotId: 'W4-LOT',
      grainTemperatureC: 25,
    });
    expect(result.code).toBe('OK');
    expect(data(result)['ignoredArgs']).toEqual(['grainTemperatureC']);
    const lots = rows(data(result)['lots']);
    expect(lots).toHaveLength(1);
    expect(lots[0]?.['mycotoxinRiskIndex']).toBe(100);
    expect(lots[0]?.['siloHeatingRisk']).toBe(true);
    expect(lots[0]?.['sampleGradeSuspected']).toBe(true);
    expect(lots[0]?.['status']).toBe('heating');
    expect(lots[0]?.['equilibriumMoisturePct']).toBeGreaterThan(0);
  });

  test('an unknown lot id is a validation result, not a harness fault', () => {
    const result = invoke('get_storage_status', buildStartingState(catalog), {
      lotId: 'MISSING',
    });
    expect(result.code).toBe('UNKNOWN_LOT');
  });
});

describe('BS-07/D-07: wet-holding clock is stamped by the storage tool path', () => {
  test('storing a wet lot starts the conservative profile clock', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      structures: base.structures.map((structure) =>
        structure.id === 'grain_bin_hopper'
          ? { ...structure, capacity: 100_000 }
          : structure,
      ),
      inventory: [grainLot({ moisturePct: 22 })],
    };
    const result = invoke('store_grain', state, {
      lotId: 'W4-LOT',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('OK');
    expect(data(result)['wetHolding']).toMatchObject({
      status: 'tracked',
      limitHours: 24,
    });
    const stored = result.state.inventory.find((lot) => lot.id === 'W4-LOT');
    expect(stored?.wetHoldingHours).toBe(0);
    expect(stored?.wetHoldingLimitHours).toBe(24);
  });
});

describe('F-03/F-06/F-09: settle_elevator prices the ranked destination', () => {
  function elevatorState(score: number) {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory: [
        grainLot({ moisturePct: 15, storageStructureId: 'elevator' }),
      ],
      extendedSystems: {
        ...base.extendedSystems,
        marketSalePaths: {
          ...base.extendedSystems?.marketSalePaths,
          contracts: base.extendedSystems?.marketSalePaths?.contracts ?? 0,
          buyerTermsOverrides: {
            coop_contract: {
              premiumCentsPerBu: 500,
              basisCentsPerBu: 200,
            },
          },
        },
      },
      reputation: {
        ...base.reputation,
        counterparties: {
          ...base.reputation?.counterparties,
          coop_contract: {
            ...base.reputation?.counterparties?.['coop_contract'],
            score,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'w4 fixture',
          },
        },
      },
    };
  }

  test('the chosen buyer premium and basis set the realized price', () => {
    const result = invoke('settle_elevator', elevatorState(50), {
      lotId: 'W4-LOT',
      dest: 'coop_contract',
    });
    expect(result.code).toBe('OK');
    const settled = data(result);
    expect(settled['buyerId']).toBe('coop_contract');
    expect(settled['premiumCentsPerBu']).toBe(9);
    expect(settled['basisCentsPerBu']).toBe(0);
    expect(settled['realizedPriceCentsPerBu']).toBe(
      (settled['flooredPriceCentsPerUnit'] as number) +
        (settled['premiumCentsPerBu'] as number) +
        (settled['basisCentsPerBu'] as number),
    );
    expect(settled['rankedNetRevenueCents']).toBeGreaterThan(0);
    expect(settled['netRevenueCents']).toBeGreaterThanOrEqual(
      settled['revenueCents'] as number,
    );
  });

  test('terms scale the already-floored price by the buyer score', () => {
    const neutral = data(
      invoke('settle_elevator', elevatorState(50), {
        lotId: 'W4-LOT',
        dest: 'coop_contract',
      }),
    );
    const trusted = data(
      invoke('settle_elevator', elevatorState(100), {
        lotId: 'W4-LOT',
        dest: 'coop_contract',
      }),
    );
    expect(neutral['reputationTermsMultiplier']).toBe(1);
    expect(trusted['reputationTermsMultiplier']).toBeCloseTo(1.1, 5);
    expect(trusted['flooredPriceCentsPerUnit']).toBeGreaterThan(
      neutral['flooredPriceCentsPerUnit'] as number,
    );
    expect(trusted['priceCentsPerUnit']).toBeGreaterThan(
      trusted['flooredPriceCentsPerUnit'] as number,
    );
  });

  test('NPC arena slots are counted in the unified receiving queue', () => {
    const base = elevatorState(50);
    const state = {
      ...base,
      competitors: {
        ...base.competitors,
        elevatorSlots: [
          {
            ...base.competitors?.elevatorSlots?.[0],
            id: 'W4-SLOT-4500',
            elevatorId: 'shared',
            day: base.clock.day,
            capacityUnits: 100_000,
            bookedUnits: 4_500,
          },
        ],
      },
    };
    const result = invoke('settle_elevator', state, {
      lotId: 'W4-LOT',
      dest: 'coop_contract',
    });
    expect(result.code).toBe('OK');
    const settled = data(result);
    expect(settled['npcBookedBu']).toBe(4_500);
    expect(settled['farmBookedBu']).toBeGreaterThanOrEqual(0);
  });
});

describe('F-07: elevator matrix previews destinations, queue and dockage', () => {
  test('the read-only preview ranks buyers and prints queue idle lines', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: [grainLot({ moisturePct: 22 })],
      competitors: {
        ...base.competitors,
        elevatorSlots: [
          {
            ...base.competitors?.elevatorSlots?.[0],
            id: 'W4-SLOT-9000',
            elevatorId: 'shared',
            day: base.clock.day,
            capacityUnits: 100_000,
            bookedUnits: 9_000,
          },
        ],
      },
    };
    const tool = findTool('get_elevator_matrix');
    expect(tool?.readOnly).toBe(true);
    const result = invoke('get_elevator_matrix', state, { lotId: 'W4-LOT' });
    expect(result.code).toBe('OK');
    const preview = data(result);
    const destinations = rows(preview['destinations']);
    expect(destinations.length).toBeGreaterThan(1);
    expect(destinations[0]?.['netRevenueCents']).toBeGreaterThanOrEqual(
      destinations[destinations.length - 1]?.['netRevenueCents'] as number,
    );
    expect(preview['npcBookedBu']).toBe(9_000);
    expect(preview['queueIdleCostCents']).toBeGreaterThan(0);
    expect(preview['ticketLines']).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: 'queue_idle' }),
        expect.objectContaining({ label: 'drying_charge' }),
      ]),
    );
    expect(result.state).toBe(state);
  });

  test('a missing lot is reported without mutating state', () => {
    const state = buildStartingState(catalog);
    const result = invoke('get_elevator_matrix', state, { lotId: 'MISSING' });
    expect(result.code).toBe('UNKNOWN_LOT');
    expect(result.state).toBe(state);
  });
});
