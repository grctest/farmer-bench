/** Regression tests for sales-readiness v2: forage/seed/byproduct farmer (58). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { FORAGE_TEST_COST_CENTS } from '../../src/farmbench/engine/forage.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = '58';

function hayLot(id: string, valueCents = 12_000) {
  return {
    id,
    productId: 'hay',
    quantity: 1_000,
    unit: 'kg',
    valueCents,
    moisturePct: 16,
    storageQuality: {
      cropId: 'alfalfa',
      storageId: 'barn' as const,
      storageLossPct: 0.005,
      handlingClass: 'forage' as const,
      moisturePct: 16,
      nightlySpoilageOwned: true,
    },
  };
}

function forageLot(inventoryLotId: string, testedRfv: number) {
  return {
    id: `FORAGE-LOT-${inventoryLotId}`,
    inventoryLotId,
    fieldId: 'F-001',
    cropId: 'alfalfa' as const,
    storageId: 'barn' as const,
    harvestedYearIndex: 0,
    harvestedDay: 1,
    moisturePct: 16,
    qualityPct: 95,
    quantityKg: 1_000,
    valueCentsPerKg: 12,
    testedRfv,
    depleted: false,
  };
}

function withHay(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [...state.inventory, hayLot('L-HAY-58'), hayLot('L-HAY-58B')],
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: [],
        lots: [forageLot('L-HAY-58', 92)],
        tests: [],
      },
    },
  };
}

describe('F-1 sell_bulk_lot is not a hay outlet', () => {
  test('hay is refused with sell_forage as the enabling tool', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession({ ...run, state: withHay(run.state) });
    const cashBefore = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_bulk_lot', {
      inventoryLotId: 'L-HAY-58',
      qty: 100,
    });
    expect(sold.code).toBe('VALIDATION_ERROR');
    expect((sold.data as Record<string, unknown>)['enablingTool']).toBe(
      'sell_forage',
    );
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'L-HAY-58')
        ?.quantity,
    ).toBe(1_000);
  });

  test('manure still sells through the byproduct outlet', async () => {
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-MANURE-58',
          productId: 'manure',
          quantity: 100,
          unit: 'kg',
          valueCents: 0,
        },
      ],
    };
    const session = createSession({ ...run, state });
    const sold = await invokeTool(session, 'sell_bulk_lot', {
      inventoryLotId: 'L-MANURE-58',
      qty: 10,
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as Record<string, unknown>)['revenueCents']).toBe(20);
  });
});

describe('F-2/F-3/F-4/F-9 forage observation surfacing', () => {
  test('RFV, honest quote, sell_forage tool and top-level forage are published', async () => {
    const run = await createRun({ seed: SEED });
    const state: FarmState = {
      ...withHay(run.state),
      inventory: withHay(run.state).inventory.map((lot) =>
        lot.id === 'L-HAY-58' ? { ...lot, testedRfv: 92 } : lot,
      ),
    };
    const observation = buildObservation(state, {
      seed: SEED,
      catalog,
      round: 0,
      maxRounds: 10,
      roundsLeft: 10,
      yesterdayResult: null,
    });
    expect(observation.forage).toBeDefined();
    const v6Forage = (
      observation as unknown as {
        v6?: {
          forage?: { lots?: readonly { id: string; testedRfv?: number }[] };
        };
      }
    ).v6?.forage;
    expect(v6Forage?.lots?.[0]?.testedRfv).toBe(92);
    const hayRows = (observation.sales?.saleableLots ?? []).filter(
      (candidate) => candidate.cropId === 'hay',
    );
    expect(hayRows.length).toBeGreaterThan(0);
    const row = hayRows[0];
    expect(row?.testedRfv).toBe(92);
    expect(row?.netQuoteCentsPerUnit).toBe(row?.spotQuoteCentsPerUnit);
    expect(row?.enablingTool).toBe('sell_forage');
  });

  test('a hay lot survives the 4-row saleable slice ahead of opening stock', async () => {
    const run = await createRun({ seed: SEED });
    const observation = buildObservation(withHay(run.state), {
      seed: SEED,
      catalog,
      round: 0,
      maxRounds: 10,
      roundsLeft: 10,
      yesterdayResult: null,
    });
    const rows = observation.sales?.saleableLots ?? [];
    expect(rows.some((row) => row.cropId === 'hay')).toBe(true);
  });

  test('the sell_forage_byproduct opportunity is rendered for a hay lot', async () => {
    const run = await createRun({ seed: SEED });
    const observation = buildObservation(withHay(run.state), {
      seed: SEED,
      catalog,
      round: 0,
      maxRounds: 10,
      roundsLeft: 10,
      yesterdayResult: null,
    });
    expect(
      (observation.opportunities ?? []).some(
        (item) => item.id === 'sell_forage_byproduct',
      ),
    ).toBe(true);
  });
});

describe('F-6 RFV test calibration', () => {
  test('the lab fee can be recovered by a one-lot revaluation swing', () => {
    // A 1,000 kg lot at 12c/kg has a +/-20% revaluation band; the test fee must
    // sit below the achievable swing rather than above it.
    expect(FORAGE_TEST_COST_CENTS).toBeLessThan(2_400);
  });
});
