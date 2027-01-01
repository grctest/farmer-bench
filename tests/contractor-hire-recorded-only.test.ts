/** Recorded-only contractor hires: no immediate work completion or grain movement. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  type CropStand,
  createCropStand,
} from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-root#Top-level tests#contractor-hire-recorded-only]]
const catalog = await loadCatalogBundle();
const SEED = 'contractor-recorded-only-seed';
const FIELD_ID = 'F-001';
const GRAIN_LOT_ID = 'L-CONTRACTOR-GRAIN';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  state: FarmState,
  args: Record<string, unknown>,
  withCatalog = true,
): ToolInvocationResult {
  const tool = findTool('hire_contractor');
  if (tool === undefined) throw new Error('missing tool hire_contractor');
  return tool.invoke(state, args, {
    ...(withCatalog ? { catalog } : {}),
    seed: SEED,
  });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withWindrow(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [
          {
            fieldId: field.id,
            cropId: 'alfalfa',
            cutYearIndex: state.clock.yearIndex,
            cutDay: Math.max(0, state.clock.day - 5),
            moisturePct: 18,
            qualityPct: 90,
            rainHits: 0,
            status: 'ready',
          },
        ],
        lots: [],
        tests: [],
      },
    },
  };
}

function withGrainLot(state: FarmState, bushels = 1000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory.filter((lot) => lot.id !== GRAIN_LOT_ID),
      {
        id: GRAIN_LOT_ID,
        productId: 'corn',
        quantity: bushels,
        unit: 'bu',
        valueCents: bushels * 100,
        storageStructureId: 'on_farm',
      },
    ],
  };
}

function matureStand(): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    biologicalYieldPerAcre: 150,
  };
}

function withMatureCrop(): FarmState {
  const base = starter();
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: [{ ...field, cropStand: matureStand() }],
  };
}

describe('baling hire settles a ready windrow into a real hay lot', () => {
  test('a ready windrow is baled, the lot is minted and one cost is debited', () => {
    const base = withWindrow(starter());
    const result = invoke(base, {
      service: 'baling',
      fieldId: FIELD_ID,
      acres: 2,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['recordedOnly']).toBe(false);
    expect(data['effect']).toBe('baled');
    const lots = result.state.extendedSystems?.forage?.lots ?? [];
    expect(lots).toHaveLength(1);
    expect(data['baleLotId']).toBe(lots[0]?.id);
    expect(result.state.extendedSystems?.forage?.fields[0]?.status).toBe(
      'baled',
    );
    expect(
      result.state.inventory.some(
        (lot) => lot.id === lots[0]?.inventoryLotId && lot.productId === 'hay',
      ),
    ).toBe(true);
    expect(result.state.finance.cashCents).toBeLessThan(base.finance.cashCents);
  });

  test('a second hire on the already-baled field mints nothing and charges nothing', () => {
    const base = withWindrow(starter());
    const first = invoke(base, {
      service: 'baling',
      fieldId: FIELD_ID,
      acres: 2,
    });
    expect(first.code).toBe('OK');
    const second = invoke(first.state, {
      service: 'baling',
      fieldId: FIELD_ID,
      acres: 2,
    });
    expect(second.code).toBe('PREREQUISITE');
    expect(second.state.extendedSystems?.forage?.lots ?? []).toHaveLength(1);
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });
});

describe('haul and trucking hires move no grain and charge once', () => {
  for (const service of ['hauling', 'trucking']) {
    test(`${service} records a single cost and one distance basis`, () => {
      const base = withGrainLot(starter());
      const tickets = base.elevator?.tickets ?? 0;
      const postings = base.ledger.postings.length;
      const result = invoke(base, {
        service,
        fieldId: FIELD_ID,
        lotId: GRAIN_LOT_ID,
        bushels: 1000,
        acres: 2,
      });
      expect(result.code).toBe('OK');
      const data = dataOf(result);
      expect(data['recordedOnly']).toBe(true);
      expect(data['nextEnablingTool']).toBe('haul_load');
      expect(data['effect']).toBe('recorded');
      expect(data['distanceKmBasis']).toBe(18);
      expect(data['distanceChargeCount']).toBe(1);
      expect(data['costCents']).toBe(
        (data['ratePerAcre'] as number) * (data['acres'] as number),
      );
      expect(
        result.state.inventory.some((lot) => lot.id === GRAIN_LOT_ID),
      ).toBe(true);
      expect(
        result.state.inventory.some((lot) => lot.id.endsWith('-ELEV')),
      ).toBe(false);
      expect(result.state.elevator?.tickets ?? 0).toBe(tickets);
      expect(result.state.ledger.postings.length - postings).toBe(1);
    });
  }

  test('a future booking is persisted as recorded-only for both haul services', () => {
    const base = withGrainLot(starter());
    for (const service of ['hauling', 'trucking']) {
      const result = invoke(base, {
        service,
        fieldId: FIELD_ID,
        lotId: GRAIN_LOT_ID,
        bushels: 1000,
        startDay: 5,
        bookOnly: true,
      });
      expect(result.code).toBe('OK');
      expect(dataOf(result)['recordedOnly']).toBe(true);
      const item = result.state.scheduled.find(
        (candidate) => candidate.kind === 'contractor_booking',
      );
      expect(item?.effectKind).toBe('recorded_only');
    }
  });
});

describe('harvest effect is gated on the crops catalog', () => {
  test('without a crops catalog the hire is recorded only', () => {
    const base = withMatureCrop();
    const result = invoke(
      base,
      { service: 'combine_harvest', fieldId: FIELD_ID, acres: 2 },
      false,
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['effect']).toBe('recorded');
    expect(result.state.fields[0]?.cropStand?.stage).toBe('mature');
    const order = result.state.workOrders.at(-1);
    expect(order?.effectData).toBeUndefined();
    expect(result.state.inventory).toEqual(base.inventory);
  });

  test('with the crops catalog a mature field is still harvested', () => {
    const base = withMatureCrop();
    const result = invoke(base, {
      service: 'combine_harvest',
      fieldId: FIELD_ID,
      acres: 2,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['effect']).toBe('harvested');
    expect(result.state.fields[0]?.cropStand).toBeUndefined();
    expect(result.state.workOrders.at(-1)?.effectData?.kind).toBe(
      'harvest_crop',
    );
  });
});
