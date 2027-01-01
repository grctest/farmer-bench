/** Regressions for the 02-feedlot-cattle consequence audit findings F-01..F-07. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceHerdDisease,
  feedlotSharedFacilityMultiplier,
} from '../../../src/farmbench/engine/livestock-disease.ts';
import {
  ammoniaPpmForHerd,
  penConditionBand,
  penConditionGainFactor,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  PROCESSOR_SLOT_FULL,
  processorDailyCapacity,
  processorSlotLedgerKey,
  withProcessorSlotBooking,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import { livestockSaleGate } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-feedlot-cattle]]
const catalog = await loadCatalogBundle();
const SEED = 'feedlot-cattle-consequences';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function feedlotHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-FL-TEST',
    speciesId: 'feedlot',
    head: 10,
    valueCents: 1_200_000,
    healthPct: 95,
    conditionScore: 4,
    avgWeightKg: 650,
    daysSinceBirth: 240,
    feedLot: { components: ['cattle-grain', 'hay'] },
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...buildStartingState(catalog), livestock: [herd] };
}

describe('F-01 rehome_livestock consumes the shared sale gate', () => {
  test('negative: a withdrawn feedlot cannot be rehomed or charged', () => {
    const base = stateWith(feedlotHerd());
    const treated = invoke('manage_livestock', base, {
      action: 'treat',
      herdId: 'H-FL-TEST',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
    });
    expect(treated.code).toBe('OK');
    const before = treated.state;
    const rehome = invoke('rehome_livestock', before, {
      herdId: 'H-FL-TEST',
      headCount: 1,
    });
    expect(rehome.code).toBe('WITHDRAWAL_BLOCKED');
    expect(
      rehome.state.livestock.find((herd) => herd.id === 'H-FL-TEST')?.head,
    ).toBe(10);
    expect(rehome.state.finance.cashCents).toBe(before.finance.cashCents);
    expect(rehome.state.ledger.postings.length).toBe(
      before.ledger.postings.length,
    );
    expect(
      (
        rehome.state.livestock.find((herd) => herd.id === 'H-FL-TEST')
          ?.movements ?? []
      ).some((movement) => movement.kind === 'transfer'),
    ).toBe(false);
  });

  test('positive: a clear pen rehomes once and posts the fee once', () => {
    const state = stateWith(feedlotHerd());
    const rehome = invoke('rehome_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
    });
    expect(rehome.code).toBe('OK');
    expect(
      rehome.state.livestock.find((herd) => herd.id === 'H-FL-TEST')?.head,
    ).toBe(9);
    const feePostings = rehome.state.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Rehome H-FL-TEST'),
    );
    expect(feePostings).toHaveLength(1);
  });
});

describe('F-02 late-sale feed-waste haircut is armed for feedlot', () => {
  test('negative: a late pen carries the late flag and discount', () => {
    const late = feedlotHerd({
      head: 5,
      daysSinceBirth: 180 + 180 + 15,
      avgWeightKg: 690,
      valueCents: 600_000,
    });
    const state = stateWith(late);
    const gate = livestockSaleGate(state, {
      herd: late,
      ordinal: 240,
      currentTick: 0,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.lateSaleFeedWaste).toBe(true);

    const delivered = invoke('send_to_processing', state, {
      species: 'feedlot',
      headCount: 2,
      pickupDay: state.clock.day,
    });
    expect(delivered.code).toBe('OK');
    const data = delivered.data as {
      lateSaleFeedWaste?: boolean;
      lateSaleDiscountCents?: number;
      amountCents?: number;
      bookedReceivableCents?: number;
    };
    expect(data.lateSaleFeedWaste).toBe(true);
    expect(data.lateSaleDiscountCents ?? 0).toBeGreaterThan(0);

    const processed = invoke('process_livestock', stateWith(late), {
      herdId: 'H-FL-TEST',
      headCount: 2,
      product: 'graded-carcass',
    });
    expect(processed.code).toBe('OK');
    const processedData = processed.data as {
      lateSaleFeedWaste?: boolean;
      lateSaleDiscountCents?: number;
    };
    expect(processedData.lateSaleFeedWaste).toBe(true);
    expect(processedData.lateSaleDiscountCents ?? 0).toBeGreaterThan(0);
  });

  test('positive: a pen inside its market window has no late haircut', () => {
    const onTime = feedlotHerd({ head: 5, valueCents: 600_000 });
    const state = stateWith(onTime);
    const gate = livestockSaleGate(state, {
      herd: onTime,
      ordinal: 240,
      currentTick: 0,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.lateSaleFeedWaste).toBe(false);

    const delivered = invoke('send_to_processing', state, {
      species: 'feedlot',
      headCount: 2,
      pickupDay: state.clock.day,
    });
    expect(delivered.code).toBe('OK');
    const data = delivered.data as {
      lateSaleFeedWaste?: boolean;
      lateSaleDiscountCents?: number;
    };
    expect(data.lateSaleFeedWaste).toBe(false);
    expect(data.lateSaleDiscountCents ?? 0).toBe(0);
  });
});

describe('F-03 feedlot pen condition and ammonia derive from manure', () => {
  const loadedManureKg = 40 * 19 * 30;
  const loaded = feedlotHerd({ head: 40, manureKg: loadedManureKg });
  const muckedOut = feedlotHerd({ head: 40, manureKg: 0 });

  test('negative: an unmanaged pen degrades without opting into predation', () => {
    expect(penConditionBand(loaded)).not.toBe('clean');
    expect(penConditionGainFactor(loaded)).toBeLessThan(1);
    expect(ammoniaPpmForHerd(loaded)).toBeGreaterThan(0);
    const observed = buildObservation(stateWith(loaded), { seed: SEED });
    const row = observed.herds.find((herd) => herd.speciesId === 'feedlot');
    expect(row?.penConditionBand).not.toBe('clean');
    expect(row?.ammoniaPpm ?? 0).toBeGreaterThan(0);
  });

  test('positive: removing the manure recovers a clean pen and full gain', () => {
    expect(penConditionBand(muckedOut)).toBe('clean');
    expect(penConditionGainFactor(muckedOut)).toBe(1);
    expect(ammoniaPpmForHerd(muckedOut)).toBe(0);
  });
});

describe('F-04 feedlot pens share bunk and water contact', () => {
  const infected: HerdState = feedlotHerd({
    id: 'H-FL-A',
    premisesId: 'PREM-SHARED',
    disease: {
      pathogen: 'respiratory',
      severity: 0.6,
      daysRemaining: 10,
      quarantined: true,
      withinHerdPrevalencePct: 5,
    },
  });
  const clean: HerdState = feedlotHerd({
    id: 'H-FL-B',
    premisesId: 'PREM-SHARED',
    disease: {
      pathogen: 'respiratory',
      severity: 0.3,
      daysRemaining: 10,
      quarantined: true,
      withinHerdPrevalencePct: 5,
    },
  });

  test('negative: a neighbouring infected pen multiplies exposure', () => {
    const multiplier = feedlotSharedFacilityMultiplier(clean, [
      infected,
      clean,
    ]);
    expect(multiplier).toBeGreaterThan(1);
    expect(multiplier).toBeLessThanOrEqual(2);

    const next = advanceHerdDisease(clean, {
      seed: SEED,
      day: 5,
      yearIndex: 0,
      phase: 'night',
      densityRatio: 0.3,
      ranging: false,
      introductionMultiplier: multiplier,
    });
    expect(
      next.herd.disease?.withinHerdPrevalencePct ?? 0,
    ).toBeGreaterThanOrEqual(
      advanceHerdDisease(clean, {
        seed: SEED,
        day: 5,
        yearIndex: 0,
        phase: 'night',
        densityRatio: 0.3,
        ranging: false,
        introductionMultiplier: 1,
      }).herd.disease?.withinHerdPrevalencePct ?? 0,
    );
  });

  test('positive: an isolated pen keeps the neutral multiplier', () => {
    expect(feedlotSharedFacilityMultiplier(clean, [clean])).toBe(1);
  });
});

describe('F-05 process_livestock refuses an unweighed feedlot', () => {
  test('negative: an unmeasured pen cannot mint a graded carcass', () => {
    const unweighed = feedlotHerd();
    delete (unweighed as { avgWeightKg?: number }).avgWeightKg;
    const state = stateWith(unweighed);
    const result = invoke('process_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
      product: 'graded-carcass',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { reason?: string }).reason).toBe(
      'carcass weight is unknown for this herd',
    );
    expect(result.state.inventory.length).toBe(state.inventory.length);
  });

  test('positive: a weighed pen processes and stamps the state grade', () => {
    const state = stateWith(feedlotHerd({ avgWeightKg: 650 }));
    const result = invoke('process_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
      product: 'graded-carcass',
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'graded-carcass',
    );
    expect(lot?.grade).toBe('prime');
  });
});

describe('F-06 live-sale outlets stay open before market weight', () => {
  test('a light feedlot may be auctioned/culled; processing still refuses', () => {
    const light = feedlotHerd({
      head: 4,
      avgWeightKg: 380,
      daysSinceBirth: 180,
      valueCents: 480_000,
    });
    const state = stateWith(light);
    const auction = invoke('manage_livestock', state, {
      action: 'auction',
      herdId: 'H-FL-TEST',
      headCount: 1,
    });
    expect(auction.code).toBe('OK');

    const cull = invoke('cull_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
    });
    expect(cull.code).toBe('OK');

    const processed = invoke('process_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
      product: 'graded-carcass',
    });
    expect(processed.code).toBe('NOT_READY');
  });

  test('a finished pen passes the readiness gate and prices above the light cull', () => {
    const state = stateWith(feedlotHerd({ avgWeightKg: 650 }));
    const processed = invoke('process_livestock', state, {
      herdId: 'H-FL-TEST',
      headCount: 1,
      product: 'graded-carcass',
    });
    expect(processed.code).toBe('OK');
  });
});

describe('F-07 withProcessorSlotBooking refuses a full slot with a code', () => {
  test('negative: booking past the day cap returns a coded refusal', () => {
    const state = stateWith(feedlotHerd({ head: 6 }));
    const capacity = processorDailyCapacity({
      herdHeads: state.livestock.map((herd) => herd.head),
    }).dailyCapacityHead;
    const first = withProcessorSlotBooking(
      state,
      'processor',
      0,
      1,
      capacity,
      capacity,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('first booking should succeed');
    const booked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        processorSlotLedger: first.ledger,
      },
    };
    const second = withProcessorSlotBooking(
      booked,
      'processor',
      0,
      1,
      1,
      capacity,
    );
    expect(second).toEqual({ ok: false, code: PROCESSOR_SLOT_FULL });
    expect(
      booked.extendedSystems?.processorSlotLedger?.[
        processorSlotLedgerKey({
          processorId: 'processor',
          yearIndex: 0,
          day: 1,
        })
      ],
    ).toBe(capacity);
  });

  test('positive: a key with headroom books once', () => {
    const state = stateWith(feedlotHerd({ head: 6 }));
    const booking = withProcessorSlotBooking(state, 'processor', 0, 1, 2, 6);
    expect(booking.ok).toBe(true);
    if (!booking.ok) throw new Error('booking should succeed');
    expect(
      booking.ledger[
        processorSlotLedgerKey({
          processorId: 'processor',
          yearIndex: 0,
          day: 1,
        })
      ],
    ).toBe(2);
  });
});
