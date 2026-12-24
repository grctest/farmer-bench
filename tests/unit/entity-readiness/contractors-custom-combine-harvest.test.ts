/** Custom combine-harvest contractor readiness regressions (CCH-01..CCH-13). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  bookContractor,
  CONTRACTOR_SERVICE_IDS,
  contractorAdjustedRemainingPct,
  contractorPoolCrewDays,
  contractorRemainingCapacityPct,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingCancellationCents,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-combine-harvest]]
const catalog = await loadCatalogBundle();
const SEED = 'cch-readiness';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

function cropStand(stage: CropStand['stage'] = 'mature'): CropStand {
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
    stage,
    biologicalYieldPerAcre: 150,
  };
}

function withStand(stage: CropStand['stage'] = 'mature'): FarmState {
  const base = starter();
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: [{ ...field, cropStand: cropStand(stage) }],
  };
}

function hire(state: FarmState, args: Record<string, unknown>) {
  return requireTool('hire_contractor').invoke(state, args, {
    catalog,
    seed: SEED,
  });
}

function dueBooking(
  overrides: Partial<ScheduledItemState> = {},
): ScheduledItemState {
  return {
    id: 'CONTRACTOR-combine_harvest-51-1',
    dueDay: 51,
    dueYearIndex: 0,
    kind: CONTRACTOR_BOOKING_KIND,
    amountCents: 140_000,
    productId: 'combine_harvest',
    quantity: 4,
    unit: 'crew-days',
    supplierId: 'F-001',
    ...overrides,
  };
}

describe('CCH-01 future combine_harvest booking settles a real harvest', () => {
  test('positive: mature stand is cut, grain and reputation settle once', () => {
    const state = { ...withStand(), scheduled: [dueBooking()] };
    const clock = clockAtTick(203);
    const before = state.finance.cashCents;
    const lots = state.inventory.length;
    const harvests = state.harvestLog?.length ?? 0;
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.fields[0]?.cropStand).toBeUndefined();
    expect(next.inventory.length).toBe(lots + 1);
    expect(next.harvestLog?.length ?? 0).toBe(harvests + 1);
    const posting = next.ledger.postings.find(
      (entry) => entry.memo === `Contractor booking ${dueBooking().id}`,
    );
    expect(
      posting?.entries.find((entry) => entry.accountId === 'contractor_expense')
        ?.amountCents,
    ).toBe(140_000);
    expect(next.finance.cashCents).toBeLessThan(before - 140_000);
    expect(getCounterpartyReputation(next, 'contractor').score).toBe(52);
    expect(
      next.notices.filter(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ).length,
    ).toBe(1);
    assertStateInvariants(next);
  });

  test('negative: immature stand defers with a maturity notice and no charge', () => {
    const state = { ...withStand('grain_fill'), scheduled: [dueBooking()] };
    const clock = clockAtTick(203);
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
    expect(next.fields[0]?.cropStand?.stage).toBe('grain_fill');
    expect(next.scheduled[0]?.id).toBe(dueBooking().id);
    expect(next.scheduled[0]?.dueDay).toBe(52);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_CROP_NOT_MATURE',
      ),
    ).toBe(true);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(false);
  });

  test('negative: the work order maps combine_harvest to harvest', () => {
    expect(
      contractorBookingWorkOrder(dueBooking(), 'F-001', 40, clockAtTick(203))
        .operation,
    ).toBe('harvest');
  });
});

describe('CCH-02 integer acres and scheduled booking invariants', () => {
  test('positive: whole-acre hire posts an integer expense', () => {
    const result = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('OK');
    const posted = (result.data as { costCents: number }).costCents;
    expect(Number.isSafeInteger(posted)).toBe(true);
    assertStateInvariants(result.state);
  });

  test('negative: fractional acres is rejected without state change', () => {
    const state = withStand();
    const result = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40.5,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { field: string }).field).toBe('acres');
    expect(result.state).toBe(state);
  });

  test('negative: fractional booked amount fails an invariant before Night', () => {
    const state = {
      ...starter(),
      scheduled: [dueBooking({ amountCents: 140_000.5 })],
    };
    expect(() => assertStateInvariants(state)).toThrow(
      /contractor booking|unsafe quantity/,
    );
  });
});

describe('CCH-03 published cents-per-acre unit', () => {
  test('positive: settlement and the advisory rate use the same published unit', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 2);
    const advisory = requireTool('get_contractor_rate').invoke(
      starter(),
      { service: 'combine_harvest', weekIndex: 2 },
      { seed: SEED },
    );
    expect(advisory.code).toBe('OK');
    expect((advisory.data as { rateCents: number }).rateCents).toBe(
      quote.quotedRateCents,
    );
    const result = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    const data = result.data as { ratePerAcre: number; costCents: number };
    expect(data.ratePerAcre).toBeGreaterThanOrEqual(3500);
    expect(data.costCents).toBe(data.ratePerAcre * 40);
  });

  test('negative: caller price inputs cannot change the advisory rate', () => {
    const derived = requireTool('get_contractor_rate').invoke(
      starter(),
      { service: 'combine_harvest', weekIndex: 2 },
      { seed: SEED },
    );
    const spoofed = requireTool('get_contractor_rate').invoke(
      starter(),
      {
        service: 'combine_harvest',
        weekIndex: 2,
        baseCents: 1,
        remainingCapacityPct: 1,
        rate: 7,
      },
      { seed: SEED },
    );
    expect(spoofed.data).toEqual(derived.data);
  });
});

describe('CCH-04 immediate immature hire is refused non-destructively', () => {
  test('positive: a mature stand is harvested and charged once', () => {
    const result = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { effect: string }).effect).toBe('harvested');
    expect(getCounterpartyReputation(result.state, 'contractor').score).toBe(
      52,
    );
  });

  test('negative: a vegetative stand returns CROP_NOT_MATURE with no mutation', () => {
    const state = withStand('vegetative');
    const result = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('CROP_NOT_MATURE');
    const data = result.data as { enablingTool: string; stage: string };
    expect(data.enablingTool).toBe('advance_one_day');
    expect(data.stage).toBe('vegetative');
    expect(result.state).toBe(state);
    expect(result.state.workOrders.length).toBe(state.workOrders.length);
    expect(noticeEnablingTool('CROP_NOT_MATURE')).toBe('advance_one_day');
  });
});

describe('CCH-05 field acreage is authoritative', () => {
  test('positive: acres equal to the field size charges and settles that field', () => {
    const result = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect((result.data as { acres: number }).acres).toBe(40);
    expect(result.state.fields[0]?.cropStand).toBeUndefined();
  });

  test('negative: a one-acre request cannot under-price a 40-acre harvest', () => {
    const result = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 1,
    });
    const data = result.data as {
      acres: number;
      costCents: number;
      ratePerAcre: number;
    };
    expect(data.acres).toBe(40);
    expect(data.costCents).toBe(data.ratePerAcre * 40);
    expect(result.state.fields[0]?.cropStand).toBeUndefined();
  });
});

describe('CCH-06 reputation cannot fabricate crew-days', () => {
  test('positive: the advertised and adjusted percentages agree at neutral standing', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 22);
    expect(
      contractorAdjustedRemainingPct(quote, { contractorScore: 50 }),
    ).toBeCloseTo(quote.remainingCapacityPct, 1);
    expect(
      contractorAdjustedRemainingPct(quote, { contractorScore: 100 }),
    ).toBeGreaterThan(quote.remainingCapacityPct);
  });

  test('negative: trusted standing still cannot book more than the physical pool', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 22);
    const bookedCrewDays = Math.floor(quote.poolCrewDays / 2);
    const physicalFree = Math.floor(
      (contractorRemainingCapacityPct(
        quote.poolCrewDays,
        quote.bookedCrewDays + bookedCrewDays,
      ) /
        100) *
        quote.poolCrewDays,
    );
    expect(physicalFree).toBeGreaterThan(0);
    const over = bookContractor({
      seed: SEED,
      service: 'combine_harvest',
      weekIndex: 22,
      crewDays: physicalFree + 1,
      bookedCrewDays,
      contractorScore: 100,
    });
    expect(over.ok).toBe(false);
    const atCapacity = bookContractor({
      seed: SEED,
      service: 'combine_harvest',
      weekIndex: 22,
      crewDays: physicalFree,
      bookedCrewDays,
      contractorScore: 100,
    });
    expect(atCapacity.ok).toBe(true);
  });

  test('negative: zero physical capacity stays unavailable at full standing', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 22);
    const none = bookContractor({
      seed: SEED,
      service: 'combine_harvest',
      weekIndex: 22,
      crewDays: 1,
      bookedCrewDays: quote.poolCrewDays,
      contractorScore: 100,
      offeredRateCents: quote.baseRateCents * 10,
    });
    expect(none.ok).toBe(false);
  });
});

describe('CCH-07/CCH-08 honours and forfeitures are once-only', () => {
  test('positive: honouring a future booking raises standing by two exactly once', () => {
    const state = { ...withStand(), scheduled: [dueBooking()] };
    const clock = clockAtTick(203);
    const first = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
    });
    expect(getCounterpartyReputation(first, 'contractor').score).toBe(52);
    const second = settleDueContractorBookings(first, clock, SEED, {
      crops: catalog.crops,
    });
    expect(getCounterpartyReputation(second, 'contractor').score).toBe(52);
  });

  test('positive: explicit cancellation charges 25% and -3 once', () => {
    const state = { ...starter(), scheduled: [dueBooking()] };
    const result = requireTool('cancel_contractor_booking').invoke(
      state,
      { bookingId: dueBooking().id },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { penaltyCents: number }).penaltyCents).toBe(
      contractorBookingCancellationCents(140_000),
    );
    expect(getCounterpartyReputation(result.state, 'contractor').score).toBe(
      47,
    );
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - contractorBookingCancellationCents(140_000),
    );
  });

  test('negative: lapsing the same booking forfeits the same 25% and -3', () => {
    const clock = clockAtTick(203);
    const state = {
      ...withStand('grain_fill'),
      scheduled: [dueBooking({ dueDay: clock.day - 10 })],
    };
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.finance.cashCents).toBe(
      state.finance.cashCents - contractorBookingCancellationCents(140_000),
    );
    expect(getCounterpartyReputation(next, 'contractor').score).toBe(47);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'CONTRACTOR_BOOKING_EXPIRED' &&
          notice.message.includes('forfeited'),
      ),
    ).toBe(true);
  });
});

describe('CCH-09 observation discloses contractor decision state', () => {
  test('positive: combine-harvest quotes, booking detail and maturity hint are visible', () => {
    const state = { ...withStand('vegetative'), scheduled: [dueBooking()] };
    const view = buildObservation(state, { seed: SEED }).contractor;
    expect(view.quotes?.combineHarvest?.weeks.length).toBe(8);
    expect(
      view.quotes?.combineHarvest?.nextWeekWithCapacity,
    ).not.toBeUndefined();
    const booking = view.bookings.find((item) => item.id === dueBooking().id);
    expect(booking?.service).toBe('combine_harvest');
    expect(booking?.fieldId).toBe('F-001');
    expect(booking?.weekIndex).toBeGreaterThanOrEqual(0);
    expect(booking?.lockedCostCents).toBe(140_000);
    expect(booking?.standStage).toBe('vegetative');
    expect(booking?.enablingTool).toBe('advance_one_day');
  });

  test('negative: a clean farm emits a neutral contractor view', () => {
    const view = buildObservation(starter(), { seed: SEED }).contractor;
    expect(view.bookings.length).toBe(0);
    expect(view.contractorScore).toBe(50);
    expect(view.quotes?.combineHarvest?.weeks.length).toBe(8);
    expect(JSON.stringify(view)).not.toContain(SEED);
  });
});

describe('CCH-10 hire does not wear or fuel owned machines', () => {
  test('positive: an owned machine is untouched by a contractor harvest', () => {
    const state = withStand();
    const machine = state.machinery.machines[0];
    expect(machine).toBeDefined();
    const result = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('OK');
    expect(result.state.machinery.machines[0]?.engineHours).toBe(
      machine?.engineHours,
    );
    expect(result.state.machinery.machines[0]?.condition).toBe(
      machine?.condition,
    );
    expect((result.data as { fuelCents: number }).fuelCents).toBe(0);
  });

  test('negative: a farm with no owned machines still harvests and settles', () => {
    const state = { ...withStand(), machinery: { machines: [] } };
    const result = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('OK');
    expect(result.state.fields[0]?.cropStand).toBeUndefined();
    expect(result.state.machinery.machines.length).toBe(0);
  });
});

describe('CCH-11 contractor source is published by both market tools', () => {
  test('positive: shared market and competitors agree on the source label', () => {
    const context = { catalog, seed: SEED };
    const shared = requireTool('get_shared_market').invoke(
      starter(),
      {},
      context,
    );
    const competitors = requireTool('get_competitors').invoke(
      starter(),
      {},
      context,
    );
    expect((shared.data as { contractorSource: string }).contractorSource).toBe(
      (competitors.data as { contractorSource: string }).contractorSource,
    );
  });

  test('negative: a state without an arena reports the seeded market', () => {
    const state = starter();
    const context = { catalog, seed: SEED };
    const shared = requireTool('get_shared_market').invoke(state, {}, context);
    expect((shared.data as { contractorSource: string }).contractorSource).toBe(
      'seeded_regional_market',
    );
  });
});

describe('CCH-12 seasonal pools reseed by year', () => {
  test('positive: the same week in two years draws a different pool', () => {
    expect(contractorPoolCrewDays(SEED, 'combine_harvest', 30, 0)).not.toBe(
      contractorPoolCrewDays(SEED, 'combine_harvest', 30, 1),
    );
    expect(
      contractorWeekQuote(SEED, 'combine_harvest', 30, 0).poolCrewDays,
    ).not.toBe(
      contractorWeekQuote(SEED, 'combine_harvest', 30, 1).poolCrewDays,
    );
  });

  test('negative: next-year bookings do not consume this year’s capacity', () => {
    const base = starter();
    const read = (state: FarmState) =>
      requireTool('get_contractor_market').invoke(state, {}, { seed: SEED });
    const clean = read(base);
    const future = read({
      ...base,
      scheduled: [
        dueBooking({
          id: 'CONTRACTOR-next-year',
          dueYearIndex: base.clock.yearIndex + 1,
          quantity: 40,
        }),
      ],
    });
    const weeks = (data: unknown) =>
      (
        data as {
          quotes: readonly {
            weeks: readonly { remainingCapacityPct: number }[];
          }[];
        }
      ).quotes[0]?.weeks.map((week) => week.remainingCapacityPct);
    expect(weeks(future.data)).toEqual(weeks(clean.data));
    expect(CONTRACTOR_SERVICE_IDS).toContain('combine_harvest');
  });
});

describe('CCH-13 advisory quotes are state-derived and service-bound', () => {
  test('positive: a service/week quote comes from the seeded market', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 2);
    const result = requireTool('get_contractor_rate').invoke(
      starter(),
      { service: 'combine_harvest', weekIndex: 2 },
      { seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { rateCents: number }).rateCents).toBe(
      quote.quotedRateCents,
    );
  });

  test('negative: a missing service is rejected before any price is returned', () => {
    const result = requireTool('get_contractor_rate').invoke(
      starter(),
      { weekIndex: 2 },
      { seed: SEED },
    );
    expect(result.code).toBe('UNKNOWN_SERVICE');
  });
});

describe('CCH-C2 booked harvest of a perennial stand settles instead of forfeiting', () => {
  function perennialState(): FarmState {
    const base = starter();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stand: CropStand = {
      ...createCropStand({
        cropId: 'alfalfa',
        baseTempC: 5,
        upperTempC: 30,
        gddTarget: 1000,
        plantingDay: 220,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 6,
        yieldUnit: 't',
      }),
      valuation: {
        kind: 'perennial',
        referencePriceCentsPerUnit: 15_000,
        harvestCostCentsPerUnit: 500,
        expectedCutsPerYear: 4,
        standLifeYears: 4,
        establishmentCostCentsPerAcre: 30_000,
      },
      stage: 'mature',
      biologicalYieldPerAcre: 5,
    };
    return { ...base, fields: [{ ...field, cropStand: stand }] };
  }

  test('positive: a cut perennial stand mints a lot, posts the locked cost once and keeps +2 standing', () => {
    const state = { ...perennialState(), scheduled: [dueBooking()] };
    const clock = clockAtTick(203);
    const lots = state.inventory.length;
    const before = getCounterpartyReputation(state, 'contractor').score;
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
    });
    // The perennial stand survives the cut with a reset stage.
    expect(next.fields[0]?.cropStand?.stage).toBe('planted');
    expect(next.fields[0]?.cropStand?.cropId).toBe('alfalfa');
    expect(next.inventory.length).toBe(lots + 1);
    const posting = next.ledger.postings.find(
      (entry) => entry.memo === `Contractor booking ${dueBooking().id}`,
    );
    expect(
      posting?.entries.find((entry) => entry.accountId === 'contractor_expense')
        ?.amountCents,
    ).toBe(140_000);
    expect(getCounterpartyReputation(next, 'contractor').score).toBe(before + 2);
    expect(next.scheduled.some((item) => item.id === dueBooking().id)).toBe(
      false,
    );
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(true);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_FORFEITED',
      ),
    ).toBe(false);
    assertStateInvariants(next);
  });

  test('negative: an immature perennial stand still defers with no charge', () => {
    const state = { ...perennialState(), scheduled: [dueBooking()] };
    const immature: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.cropStand === undefined
          ? field
          : { ...field, cropStand: { ...field.cropStand, stage: 'grain_fill' } },
      ),
    };
    const clock = clockAtTick(203);
    const next = settleDueContractorBookings(immature, clock, SEED, {
      crops: catalog.crops,
    });
    expect(next.finance.cashCents).toBe(immature.finance.cashCents);
    expect(next.scheduled.some((item) => item.id === dueBooking().id)).toBe(
      true,
    );
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(false);
  });
});
