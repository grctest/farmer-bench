/** V6 livestock sales, value write-down, movement-gate and apiary-ID regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { processorCapacityForState, processorWeightBounds, auctionSpreadFractionForState } from '../src/farmbench/engine/livestock-processing.ts';
import { certificateForHerd, appendHerdMovement } from '../src/farmbench/engine/livestock-movements.ts';
import { livestockSaleEnablingTool, livestockSaleGate } from '../src/farmbench/engine/livestock-sale-gate.ts';
import type { HerdState } from '../src/farmbench/engine/state/herd-state.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { removeHeadAndValue } from '../src/farmbench/engine/livestock-value.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { honeyTradeBlocked } from '../src/farmbench/tools/livestock/registry-apiary-harvest.ts';
import { withHiveMoveStressNotice } from '../src/farmbench/tools/livestock/registry-apiary-upkeep.ts';
import { manageBees } from '../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { buyLivestock, sellLivestockProduct } from '../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

/** Starting state for each focused case. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Minimal herd used for pure helper cases. */
function herd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-TEST',
    speciesId: 'layer',
    head: 10,
    valueCents: 1_000,
    ...overrides,
  };
}

describe('one-writer herd value removal', () => {
  test('writes value down proportionally and zero at zero head', () => {
    const partial = removeHeadAndValue(herd(), 3);
    expect(partial.herd.head).toBe(7);
    expect(partial.herd.valueCents).toBe(700);
    expect(partial.valueRemovedCents).toBe(300);
    const all = removeHeadAndValue(herd(), 10);
    expect(all.herd.head).toBe(0);
    expect(all.herd.valueCents).toBe(0);
    expect(all.valueRemovedCents).toBe(1_000);
  });

  test('updates batch and cohort counts with the remaining head', () => {
    const batched = herd({
      head: 10,
      valueCents: 1_000,
      cohorts: [
        {
          id: 'H-TEST-C1',
          herdId: 'H-TEST',
          housingId: 'confined',
          ageClass: 'layer',
          head: 6,
        },
        {
          id: 'H-TEST-C2',
          herdId: 'H-TEST',
          housingId: 'range',
          ageClass: 'layer',
          head: 4,
        },
      ],
      poultryCycle: {
        batches: [
          {
            id: 'BATCH-1',
            kind: 'layers',
            phase: 'laying',
            eggsSet: 10,
            hatched: 10,
            birdCount: 10,
          },
        ],
        incubatorCapacityEggs: 0,
        moltCount: 0,
      },
    });
    const result = removeHeadAndValue(batched, 5);
    expect(result.herd.head).toBe(5);
    expect(result.herd.cohorts?.reduce((sum, row) => sum + row.head, 0)).toBe(5);
    expect(result.herd.poultryCycle?.batches[0]?.birdCount).toBe(5);
  });
});

describe('movement certificates and gate order', () => {
  test('retains purchase identity beyond the ledger cap', () => {
    let state = baseState().livestock[0] ?? herd();
    state = appendHerdMovement(state, {
      kind: 'purchase',
      head: 1,
      yearIndex: 0,
      day: 2,
      certificateId: 'MOV-PURCHASE',
    });
    for (let index = 0; index < 260; index += 1) {
      state = appendHerdMovement(state, {
        kind: 'transfer',
        head: 1,
        yearIndex: 0,
        day: 10 + index,
        certificateId: `MOV-${index}`,
      });
    }
    expect(state.movements?.some((row) => row.kind === 'purchase')).toBe(true);
    expect(state.purchaseOnFile).toMatchObject({ yearIndex: 0, day: 2 });
    expect(certificateForHerd(state, 365)).not.toBeNull();
  });

  test('structural rejection is non-destructive and names an enabling tool', () => {
    const source = baseState();
    const first = source.livestock[0] ?? herd();
    const quarantined: HerdState = {
      ...first,
      speciesId: 'dairy_cow',
      disease: {
        pathogen: 'high_path_ai',
        severity: 0.5,
        daysRemaining: 5,
        quarantined: true,
      },
    };
    const state: FarmState = {
      ...source,
      livestock: [quarantined, ...source.livestock.slice(1)],
      inventory: [
        {
          id: 'LOT-MILK-V6',
          productId: 'milk',
          quantity: 100,
          unit: 'lb',
          valueCents: 1_000,
          origin: { herdId: quarantined.id, yearIndex: 0, day: 1 },
        },
      ],
    };
    const result = sellLivestockProduct(
      state,
      { product: 'milk', qty: 10 },
      { catalog, seed: 'v6-gate' },
    );
    expect(result.code).toBe('QUARANTINE_BLOCK');
    expect(result.state).toBe(state);
    expect(result.data.enablingTool).toBe(
      'manage_livestock action:standstill_status',
    );
    expect(
      livestockSaleEnablingTool('CERTIFICATE_REQUIRED'),
    ).toBe('manage_livestock action:movement');
  });

  test('sale gate reports fine idempotently for a persisted evasion', () => {
    const source = baseState();
    const first = source.livestock[0] ?? herd();
    const state: FarmState = {
      ...source,
      livestock: [
        {
          ...first,
          movements: [
            {
              id: 'MV-EVADE',
              kind: 'transfer',
              head: 1,
              yearIndex: 0,
              day: 1,
              note: 'unreported movement under high_path_ai standstill',
            },
          ],
        },
        ...source.livestock.slice(1),
      ],
    };
    const firstGate = livestockSaleGate(state, {
      herd: state.livestock[0] as HerdState,
      ordinal: 2,
      currentTick: state.clock.ticks,
    });
    const secondGate = livestockSaleGate(firstGate.state, {
      herd: state.livestock[0] as HerdState,
      ordinal: 2,
      currentTick: state.clock.ticks,
    });
    expect(firstGate.evasionFinePosted).toBe(true);
    expect(secondGate.evasionFinePosted).toBe(false);
  });
});

describe('state-derived processor and auction economics', () => {
  test('capacity, weight bounds and spread derive from state/catalog', () => {
    const state = baseState();
    const capacity = processorCapacityForState(state);
    expect(capacity.dailyCapacityHead).toBeGreaterThan(0);
    expect(capacity.remainingToday).toBe(capacity.dailyCapacityHead - capacity.usedToday);
    expect(processorWeightBounds({ weight_kg: 500 }, 0)).toEqual({
      minWeightKg: 300,
      maxWeightKg: 700,
    });
    expect(processorWeightBounds({ min_weight_kg: 10, max_weight_kg: 20 }, 80)).toEqual({
      minWeightKg: 10,
      maxWeightKg: 20,
    });
    const spread = auctionSpreadFractionForState(state);
    expect(spread).toBeLessThanOrEqual(0.16);
    expect(auctionSpreadFractionForState(state)).toBe(spread);
  });
});

describe('honey trade and apiary identities', () => {
  test('honey sale calls the authoritative apiary withdrawal block', () => {
    const state = baseState();
    const blocked = honeyTradeBlocked(state, 'milk');
    expect(blocked).toBeNull();
    const withHold: FarmState = {
      ...state,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 100,
            population: 1_000,
            honeyKg: 10,
            miteLevel: 1,
          },
          honeyWithdrawalUntilTick: state.clock.ticks + 4,
        },
      ] as FarmState['apiary'],
    };
    expect(honeyTradeBlocked(withHold, 'honey_extracted')?.code).toBe(
      'HONEY_WITHDRAWAL_ACTIVE',
    );
    const sold = sellLivestockProduct(
      withHold,
      { product: 'honey_extracted', qty: 1 },
      { catalog, seed: 'v6-honey' },
    );
    expect(sold.code).toBe('HONEY_WITHDRAWAL_ACTIVE');
    expect(sold.state).toBe(withHold);
  });

  test('colony ids use a high-water mark after a loss', () => {
    const established = manageBees(baseState(), { action: 'establish' }, { catalog });
    expect(established.code).toBe('OK');
    const firstId = established.state.apiary[0]?.colony.id;
    expect(firstId).toBe('B-001');
    const afterLoss: FarmState = { ...established.state, apiary: [] };
    const again = manageBees(afterLoss, { action: 'establish' }, { catalog });
    expect(again.code).toBe('OK');
    expect(again.state.apiary[0]?.colony.id).toBe('B-002');
  });

  test('hive-move notices never reuse an id in one tick', () => {
    const state = baseState();
    const first = withHiveMoveStressNotice(
      [],
      state.clock,
      'B-001',
      { healthLoss: 1, note: 'unbriefed move' },
    );
    const second = withHiveMoveStressNotice(
      first,
      state.clock,
      'B-001',
      { healthLoss: 1, note: 'second move' },
    );
    expect(second[0]?.id).not.toBe(second[1]?.id);
  });
});

describe('livestock purchase trust boundary', () => {
  test('purchase age and bred state ignore caller assertions', () => {
    const state = baseState();
    const result = buyLivestock(
      state,
      {
        speciesId: 'layer',
        head: 1,
        ageDays: 900,
        daysSinceBirth: 900,
        daysBred: 200,
        bred: true,
      },
      { catalog, seed: 'v6-buy' },
    );
    expect(result.code).toBe('OK');
    expect(result.data.ignoredArgs).toContain('ageDays');
    expect(result.data.ignoredArgs).toContain('daysBred');
    expect(result.data.bred).toBe(false);
    const bought = result.state.livestock.find(
      (candidate) => candidate.id === result.data.herdId,
    );
    expect(bought?.daysSinceBirth).not.toBe(900);
    expect(bought?.breeding?.status).not.toBe('bred');
  });
});
