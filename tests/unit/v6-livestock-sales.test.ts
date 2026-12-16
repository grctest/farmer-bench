/** V6 livestock sales, value write-down, movement-gate and apiary-ID regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { pairedDisposalClear } from '../../src/farmbench/engine/care.ts';
import { purchaseLactationDay } from '../../src/farmbench/engine/dairy-operations.ts';
import { writeHerdCalvingGenetics } from '../../src/farmbench/engine/livestock-cohorts.ts';
import {
  weanedSaleProductId,
  weanedHeadPremiumCents,
} from '../../src/farmbench/engine/livestock-growth.ts';
import {
  disposalClock,
  staleDisposalClock,
} from '../../src/farmbench/engine/livestock-husbandry.ts';
import {
  appendHerdMovement,
  certificateForHerd,
} from '../../src/farmbench/engine/livestock-movements.ts';
import {
  auctionBidsForState,
  auctionSpreadFractionForState,
  processorCapacityForState,
  processorWeightBounds,
} from '../../src/farmbench/engine/livestock-processing.ts';
import {
  livestockResidueTest,
  livestockSaleEnablingTool,
  livestockSaleGate,
  lotFoodSafetyBlock,
} from '../../src/farmbench/engine/livestock-sale-gate.ts';
import {
  removeHeadAndValue,
  weanedHerdNavCents,
} from '../../src/farmbench/engine/livestock-value.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { HerdState } from '../../src/farmbench/engine/state/herd-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { honeyTradeBlocked } from '../../src/farmbench/tools/livestock/registry-apiary-harvest.ts';
import { withHiveMoveStressNotice } from '../../src/farmbench/tools/livestock/registry-apiary-upkeep.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import {
  buyLivestock,
  sellLivestockProduct,
} from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit#Unit test suite#v6-livestock-sales]]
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
    expect(result.herd.cohorts?.reduce((sum, row) => sum + row.head, 0)).toBe(
      5,
    );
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
    expect((result.data as Record<string, unknown>)['enablingTool']).toBe(
      'manage_livestock action:standstill_status',
    );
    expect(livestockSaleEnablingTool('CERTIFICATE_REQUIRED')).toBe(
      'manage_livestock action:movement',
    );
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
    expect(capacity.remainingToday).toBe(
      capacity.dailyCapacityHead - capacity.usedToday,
    );
    expect(processorWeightBounds({ weight_kg: 500 }, 0)).toEqual({
      minWeightKg: 300,
      maxWeightKg: 700,
    });
    expect(
      processorWeightBounds({ min_weight_kg: 10, max_weight_kg: 20 }, 80),
    ).toEqual({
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
      ] as unknown as FarmState['apiary'],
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
    const established = manageBees(
      baseState(),
      { action: 'establish' },
      { catalog },
    );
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
    const first = withHiveMoveStressNotice([], state.clock, 'B-001', {
      healthLoss: 1,
      note: 'unbriefed move',
    });
    const second = withHiveMoveStressNotice(first, state.clock, 'B-001', {
      healthLoss: 1,
      note: 'second move',
    });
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
    expect((result.data as Record<string, unknown>)['ignoredArgs']).toContain(
      'ageDays',
    );
    expect((result.data as Record<string, unknown>)['bred']).toBe(false);
    expect(
      (result.data as Record<string, unknown>)['parturitionId'],
    ).toBeUndefined();
    const bought = result.state.livestock.find(
      (candidate) =>
        candidate.id === (result.data as Record<string, unknown>)['herdId'],
    );
    expect(bought?.daysSinceBirth).not.toBe(900);
    expect(bought?.breeding?.status).not.toBe('bred');
  });

  test('lactation day is bounded and a bred purchase schedules parturition', () => {
    expect(
      purchaseLactationDay({
        speciesId: 'dairy_cow',
        lactating: true,
        lactationDay: 900,
      }),
    ).toBe(305);
    expect(purchaseLactationDay({ speciesId: 'layer', lactating: true })).toBe(
      0,
    );
    const result = buyLivestock(
      baseState(),
      {
        speciesId: 'dairy_cow',
        head: 6,
        daysBred: 200,
        lactating: true,
        lactationDay: 900,
      },
      { catalog, seed: 'v6-lactation' },
    );
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['lactationDay']).toBe(305);
    expect(
      (result.data as Record<string, unknown>)['parturitionId'],
    ).toBeDefined();
  });

  test('restocking preserves the herd lactation state and reports ignored input', () => {
    const starter = baseState();
    const withoutDairy: FarmState = {
      ...starter,
      livestock: starter.livestock.filter(
        (herd) => herd.speciesId !== 'dairy_cow',
      ),
    };
    const first = buyLivestock(
      withoutDairy,
      {
        speciesId: 'dairy_cow',
        head: 6,
        lactating: true,
        lactationDay: 55,
      },
      { catalog, seed: 'v6-lactating-restock' },
    );
    expect(first.code).toBe('OK');
    const herdId = (first.data as Record<string, unknown>)['herdId'];
    const restock = buyLivestock(
      first.state,
      {
        speciesId: 'dairy_cow',
        head: 6,
        lactating: true,
        lactationDay: 200,
      },
      { catalog, seed: 'v6-lactating-restock' },
    );
    expect(restock.code).toBe('OK');
    expect(
      restock.state.livestock.find((herd) => herd.id === herdId)?.lactationDay,
    ).toBe(55);
    expect((restock.data as Record<string, unknown>)['lactationDay']).toBe(55);
    expect((restock.data as Record<string, unknown>)['ignoredArgs']).toEqual(
      expect.arrayContaining(['lactating', 'lactationDay']),
    );
  });

  test('purchase ignores caller-supplied counterparty and vet clearance', () => {
    const starter = baseState();
    const withoutDairy: FarmState = {
      ...starter,
      livestock: starter.livestock.filter(
        (herd) => herd.speciesId !== 'dairy_cow',
      ),
    };
    const result = buyLivestock(
      withoutDairy,
      {
        speciesId: 'dairy_cow',
        head: 6,
        counterpartyId: 'forged_supplier',
        veterinaryCleared: true,
      },
      { catalog, seed: 'v6-purchase-attestation' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toEqual(
      expect.arrayContaining(['counterpartyId', 'veterinaryCleared']),
    );
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === data['herdId'],
    );
    expect(herd?.movements?.[0]?.counterpartyId).toBe('breeding_stock');
  });

  test('forged vet clearance cannot shed a retired herd quarantine', () => {
    const starter = baseState();
    const template = starter.livestock[0];
    if (template === undefined) throw new Error('missing starter herd');
    const active: HerdState = {
      ...template,
      id: 'H-DAIRY-ACTIVE',
      speciesId: 'dairy_cow',
      head: 1,
      quarantineUntilDay: undefined,
    };
    const retired: HerdState = {
      ...template,
      id: 'H-DAIRY-RETIRED',
      speciesId: 'dairy_cow',
      head: 0,
      quarantineUntilDay: 100,
    };
    const state: FarmState = {
      ...starter,
      livestock: [
        ...starter.livestock.filter((herd) => herd.speciesId !== 'dairy_cow'),
        active,
        retired,
      ],
    };
    const result = buyLivestock(
      state,
      {
        speciesId: 'dairy_cow',
        head: 6,
        replacesHerdId: retired.id,
        veterinaryCleared: true,
      },
      { catalog, seed: 'v6-forged-clearance' },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.id === active.id)
        ?.quarantineUntilDay,
    ).toBe(100);
  });
});

describe('cross-call sale value and food-safety wiring', () => {
  test('gate publishes the one weaned-head premium and NAV basis', () => {
    const state = baseState();
    const weaned = herd({
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 1_200,
      weanedHead: 4,
    });
    const withWeaned: FarmState = {
      ...state,
      livestock: [weaned, ...state.livestock.slice(1)],
    };
    const gate = livestockSaleGate(withWeaned, {
      herd: weaned,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
    });
    expect(gate.weanedHead).toBe(4);
    expect(gate.weanedHeadPremiumCents).toBe(
      weanedHeadPremiumCents('beef_cow_calf', 4),
    );
    expect(gate.weanedCalfProductId).toBe(
      weanedSaleProductId('beef_cow_calf'),
    );
    expect(gate.navCents).toBe(weanedHerdNavCents(weaned));
  });

  test('quarantined and unsafe lots are blocked before settlement', () => {
    expect(
      lotFoodSafetyBlock([
        {
          id: 'LOT-Q',
          productId: 'milk',
          quantity: 1,
          unit: 'lb',
          valueCents: 10,
          quarantined: true,
        },
      ]),
    ).toMatchObject({ code: 'LOT_QUARANTINED', lotId: 'LOT-Q' });
    expect(
      lotFoodSafetyBlock([
        {
          id: 'LOT-WET',
          productId: 'grain',
          quantity: 1,
          unit: 'bu',
          valueCents: 10,
          moisturePct: 22,
        },
      ]),
    ).toMatchObject({ code: 'FEED_SAFETY_HOLD', assay: 'contaminated' });
  });

  test('auction spread is read from state, never from the caller', () => {
    const state = baseState();
    const ladder = auctionBidsForState(state, {
      head: 1,
      priceCentsPerHead: 10_000,
      seedDraws: [0.25, 0.5, 0.75],
    });
    expect(ladder.spreadFraction).toBe(auctionSpreadFractionForState(state));
    expect(
      auctionBidsForState(state, {
        head: 1,
        priceCentsPerHead: 10_000,
        seedDraws: [0.25, 0.5, 0.75],
      }).bids,
    ).toEqual(ladder.bids);
  });

  test('ET calves inherit the donor genotype', () => {
    const state = baseState();
    const donorEpds = { weaning_weight: 12, calving_ease: 3 };
    const donorHerd = herd({
      id: 'H-ET-DAM',
      speciesId: 'beef_cow_calf',
      embryoDonorGenetics: {
        herdId: 'H-ET-DONOR',
        epds: donorEpds,
        inbreedingPct: 2,
      },
    });
    const written = writeHerdCalvingGenetics(state, donorHerd, 1, {
      seed: 'v6-et',
    });
    expect(written.records[0]?.epds).toMatchObject(donorEpds);
    expect(written.records[0]?.damId).toBe('H-ET-DONOR');
    expect(written.records[0]?.inbreedingCoefficient).toBe(2);
  });

  test('paired disposal clears one carcass per disposal task', () => {
    expect(pairedDisposalClear([10, 12], [13]).remainingDeaths).toEqual([12]);
    const clock = disposalClock({
      deathOrdinals: [10, 12],
      disposeOrdinals: [13],
      clockOrdinal: 20,
      conditionSeverity: 1,
    });
    expect(clock.code).toBe('DISPOSAL_LATE');
    const stale = staleDisposalClock(
      {
        id: 'H-TEST',
        movements: [
          { id: 'D1', kind: 'death', yearIndex: 0, day: 10 },
          { id: 'D2', kind: 'death', yearIndex: 0, day: 12 },
        ],
        care: {
          recentTasks: [
            {
              id: 'DISP',
              task: 'dispose',
              yearIndex: 0,
              day: 13,
              note: 'disposed',
            },
          ],
        },
        healthPct: 20,
      } as unknown as Pick<
        HerdState,
        'id' | 'movements' | 'care' | 'healthPct' | 'disease'
      >,
      20,
    );
    expect(stale).not.toBeNull();
  });
});

describe('deterministic residue gate', () => {
  test('one lot draw is stable across day and phase', () => {
    const state = baseState();
    const lots = [
      {
        id: 'LOT-RESIDUE',
        productId: 'milk',
        quantity: 10,
        unit: 'lb',
        valueCents: 100,
        origin: { herdId: 'H-TEST', yearIndex: 0, day: 1 },
      },
    ];
    const input = {
      state,
      productId: 'milk',
      lots,
      seed: 'v6-residue',
    };
    const first = livestockResidueTest(input);
    const later = livestockResidueTest({
      ...input,
      state: {
        ...state,
        clock: { ...state.clock, day: state.clock.day + 7, phase: 'night' },
      },
    });
    expect(later).toEqual(first);
  });

  test('structural gate rejection leaves state untouched and names a tool', () => {
    const state = baseState();
    const quarantined = herd({
      speciesId: 'dairy_cow',
      disease: {
        pathogen: 'foot_and_mouth',
        severity: 0.5,
        daysRemaining: 5,
        quarantined: true,
      },
    });
    const result = livestockSaleGate(
      { ...state, livestock: [quarantined, ...state.livestock.slice(1)] },
      {
        herd: quarantined,
        ordinal: state.clock.yearIndex * 365 + state.clock.day,
        currentTick: state.clock.ticks,
      },
    );
    expect(result.code).toBe('QUARANTINE_BLOCK');
    expect(result.enablingTool).toBe(
      'manage_livestock action:standstill_status',
    );
    expect(result.state.livestock[0]?.disease?.pathogen).toBe('foot_and_mouth');
  });
});
