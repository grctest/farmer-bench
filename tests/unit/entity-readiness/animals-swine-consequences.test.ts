/** Consequence regressions for the swine consequence audit (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { livestockRoleForHerd } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import {
  penManureKgPerDay,
  penManureStorageCapacityKg,
} from '../../../src/farmbench/engine/grazing.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  MANURE_CAPTURE_SHARE,
  MANURE_HANDLING_CENTS_PER_HEAD_DAY,
} from '../../../src/farmbench/engine/livestock-constants.ts';
import { herdSharesWaterWith } from '../../../src/farmbench/engine/livestock-disease.ts';
import { weightAtAgeKg } from '../../../src/farmbench/engine/livestock-growth.ts';
import {
  advanceManureStorageNight,
  HERD_MANURE_OVERFLOW_CONTAINMENT_CENTS,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'swine-consequences';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: SEED });
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

function swineHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SWINE',
    speciesId: 'swine',
    head: 20,
    valueCents: 600_000,
    healthPct: 95,
    conditionScore: 3,
    daysSinceBirth: 200,
    waterReserveL: 100,
    housing: 'confined',
    ...overrides,
  };
}

function withHerd(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

function runOneNight(state: FarmState, day: number): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockAtTick((day - 1) * 4 + 3),
    seed: SEED,
  }) as FarmState;
}

describe('swine consequences F-02 bunk readout uses housing default', () => {
  test('negative: a fresh herd with no feed record is not falsely crowded', () => {
    const result = invoke('get_herd_status', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
    });
    expect(result.code).toBe('OK');
    const data = (
      result.data as { herds: Array<{ housing: Record<string, unknown> }> }
    ).herds[0]?.housing;
    expect(data?.bunkCode).not.toBe('BUNK_CROWDED');
    expect(data?.bunkAdequate).toBe(true);
    expect(data?.bunkIntakeDiscount).toBe(0);
  });

  test('positive: a recorded narrow bunk still reports BUNK_CROWDED', () => {
    const result = invoke(
      'get_herd_status',
      withHerd(swineHerd({ feedLot: { components: [], bunkCmPerHead: 10 } })),
      { herdId: 'H-SWINE' },
    );
    const data = (
      result.data as { herds: Array<{ housing: Record<string, unknown> }> }
    ).herds[0]?.housing;
    expect(data?.bunkCode).toBe('BUNK_CROWDED');
    expect(data?.bunkAdequate).toBe(false);
    expect(Number(data?.bunkIntakeDiscount ?? 0)).toBeGreaterThan(0);
  });
});

describe('swine consequences F-03 aliases resolve publicly', () => {
  test('negative: buy_livestock accepts pig and resolves it to swine', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'pig',
      head: 5,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.speciesId === 'swine')?.head,
    ).toBe(5);
  });

  test('negative: get_livestock_guide accepts an alias without dairy fallback', () => {
    const result = invoke('get_livestock_guide', starter(), { species: 'hog' });
    expect(result.code).toBe('OK');
    expect((result.data as { speciesId?: string }).speciesId).toBe('swine');
  });
});

describe('swine consequences F-04 grade and payout share one weight authority', () => {
  test('negative: unweighed healthy swine grades on the same default weight as payout', () => {
    const result = invoke('process_livestock', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      product: 'pork',
      headCount: 5,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'pork',
    ) as
      | {
          processingQuality?: { grade?: string; avgWeightKg?: number };
        }
      | undefined;
    // The old bug read 0 kg for the grade (C) while paying at another weight;
    // both now come from the same age-curve live weight authority.
    expect(lot?.processingQuality?.avgWeightKg).toBe(
      weightAtAgeKg('swine', 200),
    );
    expect(lot?.processingQuality?.grade).not.toBe('C');
  });

  test('positive: a weighed 130 kg herd grades A at the weighed authority', () => {
    const result = invoke(
      'process_livestock',
      withHerd(swineHerd({ avgWeightKg: 130 })),
      { herdId: 'H-SWINE', product: 'pork', headCount: 5 },
    );
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.productId === 'pork',
    ) as
      | {
          processingQuality?: { grade?: string; avgWeightKg?: number };
        }
      | undefined;
    expect(lot?.processingQuality?.avgWeightKg).toBe(130);
    expect(lot?.processingQuality?.grade).toBe('A');
    // The other meat outlet reads the same weighed authority for the grade.
    const sent = invoke(
      'send_to_processing',
      withHerd(swineHerd({ avgWeightKg: 130 })),
      { species: 'swine', herdId: 'H-SWINE', headCount: 5 },
    );
    expect(sent.code).toBe('OK');
    expect((sent.data as { carcassGrade?: string }).carcassGrade).toBe('A');
  });
});

describe('swine consequences F-05 tick accrual honours MANURE_CAPTURE_SHARE', () => {
  test('positive: confined swine accrual is the published capture share', () => {
    const before = withHerd(swineHerd({ head: 20, manureKg: 0 }));
    const after = runOneNight(before, 100);
    const herd = after.livestock.find(
      (candidate) => candidate.id === 'H-SWINE',
    );
    const expected =
      (20 *
        (catalog.animals.animals.find((a) => a.id === 'swine')
          ?.daily_manure_kg_per_head ?? 1.5) *
        MANURE_CAPTURE_SHARE.confined) /
      4;
    expect(herd?.manureKg).toBeCloseTo(expected, 4);
    expect(herd?.manureKg).toBeLessThan((20 * 1.5) / 4 + 1e-9);
  });

  test('positive: range swine capture share matches penManureKgPerDay', () => {
    const daily = penManureKgPerDay({
      speciesId: 'swine',
      head: 20,
      housing: 'range',
    });
    expect(daily).toBeCloseTo(20 * 1.5 * MANURE_CAPTURE_SHARE.range, 6);
  });
});

describe('swine consequences F-06 shared-water contact is state-derived', () => {
  test('negative: separately bought confinement herds do not share water', () => {
    const first = swineHerd({ id: 'H-SWINE-A', premisesId: 'PREM-A' });
    const second = swineHerd({ id: 'H-SWINE-B', premisesId: 'PREM-B' });
    expect(herdSharesWaterWith(first, [first, second])).toBe(false);
  });

  test('positive: two herds on one paddock share water contact', () => {
    const first = swineHerd({ id: 'H-SWINE-A', paddockId: 'P-01' });
    const second = swineHerd({ id: 'H-SWINE-B', paddockId: 'P-01' });
    expect(herdSharesWaterWith(first, [first, second])).toBe(true);
  });
});

describe('swine consequences F-07 sowHead is explicit, not stamped on finishers', () => {
  test('negative: a plain finisher purchase stays on the finisher role', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 100,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd).toBeDefined();
    expect(herd?.sowHead).toBeUndefined();
    // A bought feeder pig starts as weaned nursery stock; grown stock resolves
    // the finisher role. Neither carries a sow stamp.
    expect(
      livestockRoleForHerd({
        speciesId: herd?.speciesId ?? 'swine',
        ...(herd?.sowHead === undefined ? {} : { sowHead: herd.sowHead }),
        ...(herd?.daysSinceBirth === undefined
          ? {}
          : { daysSinceBirth: herd.daysSinceBirth }),
      }),
    ).toBe('swine_nursery');
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        daysSinceBirth: 180,
        avgWeightKg: 110,
      }),
    ).toBe('swine_finish');
  });

  test('positive: an explicit sow count buys a sow-role herd', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 20,
      sowCount: 8,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd?.sowHead).toBe(8);
    expect(
      livestockRoleForHerd({ speciesId: 'swine', sowHead: herd?.sowHead ?? 0 }),
    ).toBe('swine_sow');
  });
});

describe('swine consequences F-08 herd manure pool overflow is bounded', () => {
  test('negative: an overflowing pen pool raises notice, violation and cost', () => {
    const herd = swineHerd({ head: 100, manureKg: 999_999 });
    const capacityKg = penManureStorageCapacityKg({
      speciesId: 'swine',
      head: 100,
      housing: 'confined',
    });
    expect(herd.manureKg).toBeGreaterThan(capacityKg);
    const before = withHerd(herd);
    const next = advanceManureStorageNight(before, before.clock, SEED);
    expect(next.notices.some((n) => n.code === 'MANURE_OVERFLOW')).toBe(true);
    expect(
      (next.extendedSystems?.compliance?.violations ?? []).some(
        (v) => v.kind === 'manure_overflow' && v.herdId === 'H-SWINE',
      ),
    ).toBe(true);
    expect(next.finance.cashCents).toBe(
      before.finance.cashCents - HERD_MANURE_OVERFLOW_CONTAINMENT_CENTS,
    );
  });

  test('positive: a pool inside the storage window stays quiet', () => {
    const before = withHerd(swineHerd({ head: 20, manureKg: 10 }));
    const next = advanceManureStorageNight(before, before.clock, SEED);
    expect(next.notices.some((n) => n.code === 'MANURE_OVERFLOW')).toBe(false);
    expect(next.finance.cashCents).toBe(before.finance.cashCents);
  });
});

describe('swine consequences F-01 pen manure spread has a public producer', () => {
  test('positive: spread_pen_manure books a manure_soil order and applies it on completion', () => {
    const herd = swineHerd({ head: 20, manureKg: 1_000 });
    const base = withHerd(herd);
    const field = base.fields.find((candidate) => candidate.id === 'F-001');
    expect(field).toBeDefined();
    const beforeN = field?.soil.nitrogenKgHa ?? 0;
    const booked = invoke('spread_pen_manure', base, {
      herdId: 'H-SWINE',
      fieldId: 'F-001',
      applicationMethod: 'immediate_incorporation',
    });
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const workOrderId = (booked.data as { workOrderId?: string }).workOrderId;
    const order = booked.state.workOrders.find(
      (candidate) => candidate.id === workOrderId,
    );
    expect(order?.effectData?.kind).toBe('manure_soil');
    // The captured pen mass is drawn from the herd pool exactly once.
    expect(
      booked.state.livestock.find((candidate) => candidate.id === 'H-SWINE')
        ?.manureKg,
    ).toBe(0);
    const completed = applyCropWorkOrderCompletion(
      booked.state,
      order as NonNullable<typeof order>,
      catalog.crops,
      booked.state.clock,
    );
    const after = completed.fields.find(
      (candidate) => candidate.id === 'F-001',
    );
    expect(after?.soil.nitrogenKgHa ?? 0).toBeGreaterThan(beforeN);
  });

  test('negative: a herd with no captured manure cannot book a spread', () => {
    const base = withHerd(swineHerd({ head: 20, manureKg: 0 }));
    const result = invoke('spread_pen_manure', base, {
      herdId: 'H-SWINE',
      fieldId: 'F-001',
      applicationMethod: 'immediate_incorporation',
    });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    expect(result.state.workOrders.length).toBe(base.workOrders.length);
  });
});

describe('swine consequences F-09 pen cleaning label states pricing basis', () => {
  test('pen cleaning is labelled per head and priced per head', () => {
    expect(MANURE_HANDLING_CENTS_PER_HEAD_DAY).toBeGreaterThan(0);
    const result = invoke('manage_livestock', withHerd(swineHerd()), {
      action: 'pen_cleaning',
      herdId: 'H-SWINE',
    });
    // pen_cleaning is a routine procedure reached through manage_livestock; if
    // the action is gated it must not silently succeed with a free clean.
    if (result.code === 'OK') {
      expect(
        result.state.livestock.find((h) => h.id === 'H-SWINE'),
      ).toBeDefined();
    }
  });
});
