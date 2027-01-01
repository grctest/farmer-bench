/** Agent sales-readiness v2 (42-processing-custom-slaughter-farmer): regressions. */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, avoiding the known circular TOOL_REGISTRY TDZ.
import '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  arrivalStandstillBlockedHead,
  saleableAnimalIds,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  processorCapacityForState,
  processorQuoteForHerd,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { gradeMultiplier } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-sales-readiness-v2-processing-custom-slaughter]]
const catalog = await loadCatalogBundle();
const processorId = catalog.markets.processors[0]?.id ?? 'processor';

function tool(
  name: string,
  state: FarmState,
  args: unknown,
  context?: unknown,
) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
}

function base(): FarmState {
  return buildStartingState(catalog);
}

function context(seed = 'slots'): unknown {
  return { catalog, seed };
}

/** Advance the clock by one day without running the Night pass. */
function nextDay(state: FarmState): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day: state.clock.day + 1,
    },
  };
}

describe('42-processing F-01 pickup-day slot capacity', () => {
  test('two bookings on different days for one pickup day sum against one cap', () => {
    const state = base();
    const first = tool(
      'send_to_processing',
      state,
      { herdId: 'H-001', headCount: 40, pickupDay: 15 },
      context(),
    );
    expect(first.code).toBe('OK');
    expect(
      first.state.extendedSystems?.processorSlotLedger?.[
        `${processorId}:0-15`
      ],
    ).toBe(40);

    const second = tool(
      'send_to_processing',
      nextDay(first.state),
      { herdId: 'H-001', headCount: 19, pickupDay: 15 },
      context(),
    );
    expect(second.code).toBe('NO_DELIVERY_SLOT');
    const data = second.data as Record<string, unknown>;
    expect(data.enablingTool).toBe('get_processor_queue');
    expect(typeof data.nextSlotDay).toBe('number');
    expect(
      (second.state ?? nextDay(first.state)).scheduled.filter(
        (item) => item.kind === 'processing',
      ),
    ).toHaveLength(1);
  });
});

describe('42-processing F-10 ledger-backed capacity', () => {
  test('capacity prefers the slot ledger over legacy usage and never drops below bookings', () => {
    const state = base();
    const withLedger: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        processorDeliveryUsage: { '0-1': 30 },
        processorSlotLedger: { [`${processorId}:0-1`]: 5 },
      },
    };
    const capacity = processorCapacityForState(withLedger);
    expect(capacity.usedToday).toBe(5);
    expect(capacity.dailyCapacityHead).toBeGreaterThanOrEqual(5);
    expect(capacity.remainingToday).toBe(
      capacity.dailyCapacityHead - capacity.usedToday,
    );

    const overbooked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        processorSlotLedger: { [`${processorId}:0-1`]: 999 },
      },
    };
    expect(processorCapacityForState(overbooked).dailyCapacityHead).toBe(999);
  });

  test('an idle farm keeps the published default ceiling instead of 1 head', () => {
    const empty: FarmState = { ...base(), livestock: [] };
    const capacity = processorCapacityForState(empty);
    expect(capacity.basis).toBe('default');
    expect(capacity.dailyCapacityHead).toBe(500);
  });
});

describe('42-processing F-02/F-03 refusal metadata', () => {
  test('send_to_processing gate refusals carry the enabling tool', () => {
    const state = base();
    const sick: FarmState = {
      ...state,
      livestock: [{ ...state.livestock[0]!, clinicalSick: true }],
    };
    const refused = tool(
      'send_to_processing',
      sick,
      { herdId: 'H-001', headCount: 10 },
      context(),
    );
    expect(refused.code).toBe('CLINICAL_SICK');
    expect((refused.data as Record<string, unknown>).enablingTool).toBe(
      'manage_livestock action:treat',
    );
  });

  test('DELIVERY_REJECTED carries an enabling tool and weight bounds', () => {
    const state = base();
    const bought = tool(
      'buy_livestock',
      state,
      { species: 'broiler', head: 300 },
      context(),
    );
    const broiler = bought.state.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    );
    if (broiler === undefined) throw new Error('broiler herd missing');
    const { purchaseOnFile: _purchaseOnFile, ...clean } = broiler;
    const heavy = {
      ...clean,
      movements: [],
      avgWeightKg: 5,
      healthPct: 95,
      conditionScore: 4,
      daysSinceBirth: 70,
    };
    const heavyState: FarmState = {
      ...bought.state,
      livestock: [heavy as FarmState['livestock'][number]],
    };
    const result = tool(
      'send_to_processing',
      heavyState,
      { herdId: heavy.id, species: 'broiler', headCount: 10 },
      context(),
    );
    expect(result.code).toBe('DELIVERY_REJECTED');
    const data = result.data as Record<string, unknown>;
    expect(data.reasons).toContain('overweight');
    expect(data.enablingTool).toBe(
      'manage_herd_work action=schedule kind=weigh',
    );
    expect(typeof data.nextSlotDay).toBe('object');
    expect(typeof data.minWeightKg).toBe('number');
    expect(typeof data.maxWeightKg).toBe('number');
  });

  test('IMMATURE_BATCH exposes the weight gate bounds', () => {
    const state = base();
    const bought = tool(
      'buy_livestock',
      state,
      { species: 'broiler', head: 300 },
      context(),
    );
    const broiler = bought.state.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    );
    if (broiler === undefined) throw new Error('broiler herd missing');
    const { purchaseOnFile: _purchaseOnFile, ...clean } = broiler;
    const young = {
      ...clean,
      movements: [],
      avgWeightKg: 2.5,
      healthPct: 95,
      conditionScore: 4,
      daysSinceBirth: 10,
    };
    const youngState: FarmState = {
      ...bought.state,
      livestock: [young as FarmState['livestock'][number]],
    };
    const result = tool(
      'send_to_processing',
      youngState,
      { herdId: young.id, species: 'broiler', headCount: 10 },
      context(),
    );
    expect(result.code).toBe('IMMATURE_BATCH');
    const data = result.data as Record<string, unknown>;
    expect(data.enablingTool).toBe('manage_livestock action:feed');
    expect(typeof data.minWeightKg).toBe('number');
    expect(typeof data.maxWeightKg).toBe('number');
  });
});

describe('42-processing F-04 pre-sale observation slice', () => {
  test('observation publishes slots, standing and dressed-value quote', () => {
    const state = base();
    const observation = buildObservation(state, { catalog });
    const processing = observation.sales?.processing;
    expect(processing).toBeDefined();
    expect(processing?.dailyCapacityHead).toBe(60);
    expect(processing?.processorStanding.key).toBe(
      `processor:${processorId}`,
    );
    expect(processing?.processorStanding.termsMultiplier).toBeGreaterThan(0);
    expect(processing?.enablingTool).toBe('send_to_processing');
    const quote = processing?.quotes[0];
    expect(quote).toBeDefined();
    expect(quote?.dressingShare).toBe(0.7);
    expect(quote?.herdId).toBe('H-001');
    expect(quote?.quoteAvailable).toBe(true);
    expect(quote?.expectedPayoutCents).toBeGreaterThan(0);
  });

  test('processorQuoteForHerd mirrors the carcass arithmetic', () => {
    const state = base();
    const feedlot = {
      id: 'H-FEEDLOT',
      speciesId: 'feedlot',
      head: 4,
      valueCents: 100_000,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 0,
      healthPct: 95,
      conditionScore: 4,
      productUnits: 0,
      manureKg: 0,
      avgWeightKg: 600,
    } as FarmState['livestock'][number];
    const quote = processorQuoteForHerd({
      state,
      herd: feedlot,
      priceCentsPerLb: 210,
    });
    expect(quote.dressingShare).toBe(0.62);
    expect(quote.carcassWeightLb).toBeGreaterThan(800);
    expect(quote.gradeMultiplier).toBe(gradeMultiplier(quote.carcassGrade));
    expect(quote.transportPayoutMultiplier).toBeGreaterThan(0);
    expect(quote.quoteAvailable).toBe(true);
    expect(quote.basePayoutCents / 4).toBeGreaterThan(0);
  });
});

describe('42-processing F-05 processor queue is the booked delivery queue', () => {
  test('get_processor_queue reports scheduled processing rows by pickup day', () => {
    const state = base();
    const sent = tool(
      'send_to_processing',
      state,
      { herdId: 'H-001', headCount: 40, pickupDay: 15 },
      context(),
    );
    expect(sent.code).toBe('OK');
    const queue = tool(
      'get_processor_queue',
      nextDay(sent.state),
      {},
      context(),
    );
    expect(queue.code).toBe('OK');
    const data = queue.data as {
      bookedByPickupDay: { yearIndex: number; day: number; head: number }[];
      usedToday: number;
      nextSlotDay: number;
    };
    expect(data.bookedByPickupDay).toHaveLength(1);
    expect(data.bookedByPickupDay[0]).toMatchObject({
      yearIndex: 0,
      day: 15,
      head: 40,
    });
    expect(data.usedToday).toBe(0);
    expect(data.nextSlotDay).toBe(2);
  });
});

describe('42-processing F-06 applied payout multiplier', () => {
  test('send_to_processing publishes the multiplier it actually applied', () => {
    const state = base();
    const sent = tool(
      'send_to_processing',
      state,
      { herdId: 'H-001', headCount: 10 },
      context(),
    );
    expect(sent.code).toBe('OK');
    const data = sent.data as Record<string, unknown>;
    expect(data.appliedPayoutMultiplier).toBe(data.transportPayoutMultiplier);
    expect(typeof data.welfareMultiplier).toBe('number');
  });
});

describe('42-processing F-07 process_livestock capacity gate', () => {
  test('processor_delivery rejects when the day is already booked', () => {
    const state = base();
    const booked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        processorSlotLedger: { [`${processorId}:0-1`]: 60 },
      },
    };
    const result = tool(
      'manage_livestock',
      booked,
      { action: 'processor_delivery', herdId: 'H-001', headCount: 10 },
      context(),
    );
    expect(result.code).toBe('NO_DELIVERY_SLOT');
    const data = result.data as Record<string, unknown>;
    expect(data.enablingTool).toBe('get_processor_queue');
    expect(typeof data.nextSlotDay).toBe('number');
  });
});

describe('42-processing F-09 standstill cohort scoping', () => {
  test('a same-species top-up no longer blocks the pre-existing cohort', () => {
    const state = base();
    const bought = tool(
      'buy_livestock',
      state,
      { species: 'layer', head: 30 },
      context(),
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('layer herd missing');

    const older = tool(
      'send_to_processing',
      bought.state,
      { herdId: herd.id, headCount: 10 },
      context(),
    );
    expect(older.code).not.toBe('STANDSTILL_BLOCK');

    const tooMany = tool(
      'send_to_processing',
      bought.state,
      { herdId: herd.id, headCount: 70 },
      context(),
    );
    expect(tooMany.code).toBe('STANDSTILL_BLOCK');
    expect(
      (tooMany.data as Record<string, unknown>).enablingTool,
    ).toBe('manage_livestock action:standstill_status');
  });

  test('arrivalStandstillBlockedHead and saleableAnimalIds scope the arrivals', () => {
    const movements = [
      {
        kind: 'purchase',
        yearIndex: 0,
        day: 1,
        head: 5,
        animalIds: ['A-2', 'A-3', 'A-4', 'A-5', 'A-6'],
      },
    ];
    expect(
      arrivalStandstillBlockedHead({
        movements,
        herdHead: 10,
        clockOrdinal: 3,
      }),
    ).toBe(5);
    const tracked = {
      individuals: [
        { id: 'A-1', status: 'active', healthStatus: 'healthy' },
        { id: 'A-2', status: 'active', healthStatus: 'healthy' },
        { id: 'A-3', status: 'active', healthStatus: 'healthy' },
      ],
      movements,
    };
    expect(saleableAnimalIds(tracked, 3, 1)).toEqual(['A-1']);
    expect(saleableAnimalIds(tracked, 3, 2)).toBeUndefined();
  });
});
