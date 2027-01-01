/** Custom combine-harvest contractor readiness regressions (CCH-01..CCH-13). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  bookContractor,
  CONTRACTOR_SERVICE_IDS,
  cancellationPenaltyCents,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorPoolCrewDays,
  contractorRemainingCapacityPct,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  contractorBookingCancellationCents,
  contractorBookingWorkOrder,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import { isCombineHarvestCrop } from '../../../src/farmbench/engine/harvest.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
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
import { PUBLISHED_CONTRACTOR_SERVICES } from '../../../src/farmbench/tools/registry/advanced-systems.ts';
import { CONTRACTOR_SERVICES } from '../../../src/farmbench/tools/registry/machinery.ts';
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
    clock: { ...base.clock, day: 150, ticks: (150 - 1) * 4 },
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
    expect(next.finance.cashCents).toBe(before - 140_000);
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
    expect(view.quotes?.combineHarvest?.weeks.length).toBe(9);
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
    expect(view.quotes?.combineHarvest?.weeks.length).toBe(9);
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

describe('CCH-M1 / CCH-M2 / CCH-M7 / CCH-M10 / CCH-M11 / CCH-M12 contractor fixes', () => {
  test('CCH-M1 combine physics apply only to grain-combine crops', () => {
    expect(isCombineHarvestCrop('potato')).toBe(false);
    expect(isCombineHarvestCrop('sugar_beet')).toBe(false);
    expect(isCombineHarvestCrop('corn')).toBe(true);
  });

  test('CCH-M2 an observation booking quote equals the charged rate', () => {
    const booked = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(booked.code).toBe('OK');
    const observation = buildObservation(booked.state);
    const row = observation.contractor?.bookings[0];
    expect(row?.quotedRatePerAcre).toBe(row?.ratePerAcre);
  });

  test('CCH-M7 a cash-poor cancellation settles through payable, not a refusal', () => {
    const base = withStand();
    const state: FarmState = {
      ...base,
      scheduled: [dueBooking()],
      finance: { ...base.finance, cashCents: 0 },
    };
    const result = requireTool('cancel_contractor_booking').invoke(
      state,
      { bookingId: dueBooking().id },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(result.state.scheduled).toHaveLength(0);
    expect(
      accountBalanceCents(result.state.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
  });

  test('CCH-M10 the public penalty helper and live forfeiture agree', () => {
    expect(cancellationPenaltyCents(140_000)).toBe(
      contractorBookingCancellationCents(140_000),
    );
  });

  test('CCH-M11 nextAvailable never reports a week the physical cap cannot cover', () => {
    const quote = contractorWeekQuote(SEED, 'combine_harvest', 0);
    const half = Math.floor(quote.poolCrewDays / 2);
    const halfBooked = { ...quote, bookedCrewDays: half };
    const free = contractorAvailableCrewDays(halfBooked, {
      contractorScore: 100,
    });
    expect(
      nextWeekWithCapacityFor([halfBooked], 0, free + 1, {
        contractorScore: 100,
      }),
    ).toBeNull();
  });

  test('CCH-M12 a catalog-less combine hire is refused before charging', () => {
    const state = withStand();
    const result = requireTool('hire_contractor').invoke(
      state,
      { service: 'combine_harvest', fieldId: 'F-001', acres: 40 },
      { seed: SEED },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('CCH-M3 / CCH-M4 / CCH-M6 / CCH-M13 contractor authority fixes', () => {
  test('CCH-M6 published services include baling and drill', () => {
    expect(PUBLISHED_CONTRACTOR_SERVICES).toContain('baling');
    expect(PUBLISHED_CONTRACTOR_SERVICES).toContain('drill');
  });

  test('CCH-M3 advisory rate equals the adjusted contractor market quote', () => {
    const state = { ...starter(), clock: { ...starter().clock, day: 43 } };
    const advisory = requireTool('get_contractor_rate').invoke(
      state,
      { service: 'combine_harvest', weekIndex: 6 },
      { seed: SEED },
    );
    const market = requireTool('get_contractor_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    );
    const quotes = (
      market.data as {
        quotes: {
          service: string;
          weeks: { weekIndex: number; quotedRateCents: number }[];
        }[];
      }
    ).quotes;
    const week = quotes
      .find((row) => row.service === 'combine_harvest')
      ?.weeks.find((row) => row.weekIndex === 6);
    if (week === undefined) throw new Error('missing combine_harvest quote');
    expect(advisory.code).toBe('OK');
    expect((advisory.data as { rateCents: number }).rateCents).toBe(
      week.quotedRateCents,
    );
  });

  test('CCH-M4 bookedCrewDays is seeded demand at neutral standing', () => {
    const status = requireTool('get_machinery_status').invoke(
      starter(),
      {},
      { catalog, seed: SEED },
    );
    const quote = (
      status.data as {
        contractor: {
          quotes: {
            service: string;
            bookedCrewDays: number;
            seededBookedCrewDays: number;
          }[];
        };
      }
    ).contractor.quotes.find((row) => row.service === 'combine_harvest');
    expect(quote?.bookedCrewDays).toBe(quote?.seededBookedCrewDays);
  });

  test('CCH-M13 a contractor harvest on stony ground posts no repairs', () => {
    const base = withStand();
    const state: FarmState = {
      ...base,
      clock: clockAtTick((150 - 1) * 4),
      fields: base.fields.map((field) => ({ ...field, stoneLoad: 2 })),
    };
    const beforeRepairs = state.ledger.postings.filter((posting) =>
      posting.entries.some((entry) => entry.accountId === 'repairs'),
    ).length;
    const result = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.ledger.postings.filter((posting) =>
        posting.entries.some((entry) => entry.accountId === 'repairs'),
      ).length,
    ).toBe(beforeRepairs);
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
    expect(getCounterpartyReputation(next, 'contractor').score).toBe(
      before + 2,
    );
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
          : {
              ...field,
              cropStand: { ...field.cropStand, stage: 'grain_fill' },
            },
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

describe('CH-01/CH-02/CH-05/CH-06 booked harvest parity regressions', () => {
  test('CH-01 booked harvest defers on an untrafficable field with no charge', () => {
    const base = withStand();
    const state: FarmState = {
      ...base,
      scheduled: [dueBooking()],
      fields: base.fields.map((field) => ({
        ...field,
        trafficable: false,
      })),
    };
    const clock = clockAtTick(203);
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
    expect(next.fields[0]?.cropStand?.stage).toBe('mature');
    expect(next.scheduled.some((item) => item.id === dueBooking().id)).toBe(
      true,
    );
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'FIELD_NOT_TRAFFICABLE' &&
          notice.id.includes(dueBooking().id),
      ),
    ).toBe(true);
    expect(
      next.notices.some(
        (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
      ),
    ).toBe(false);
  });

  test('CH-01 booked harvest defers outside a dated harvest window', () => {
    const base = starter();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stand: CropStand = {
      ...createCropStand({
        cropId: 'dry_bean',
        baseTempC: 10,
        gddTarget: 1000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 150,
        yieldUnit: 'lb',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 35,
          harvestCostCentsPerUnit: 20,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature',
      biologicalYieldPerAcre: 150,
    };
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200, ticks: (200 - 1) * 4 },
      fields: [{ ...field, cropStand: stand }],
      scheduled: [dueBooking({ dueDay: 200 })],
    };
    const clock = clockAtTick((200 - 1) * 4 + 3);
    const next = settleDueContractorBookings(state, clock, SEED, {
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'OUTSIDE_HARVEST_WINDOW' &&
          notice.id.includes(dueBooking().id),
      ),
    ).toBe(true);
    expect(next.fields[0]?.cropStand?.stage).toBe('mature');
  });

  test('CH-02 booked and immediate contractor harvests price identical combine loss', () => {
    const immediate = hire(withStand(), {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(immediate.code).toBe('OK');
    const bookedState = {
      ...withStand(),
      scheduled: [dueBooking({ dueDay: 150 })],
    };
    const booked = settleDueContractorBookings(
      bookedState,
      clockAtTick((150 - 1) * 4),
      SEED,
      { crops: catalog.crops, grainHandling: catalog.grainHandling },
    );
    const lotBushels = (state: FarmState) =>
      state.inventory
        .filter((lot) => lot.productId === 'corn')
        .reduce((total, lot) => total + lot.quantity, 0);
    expect(lotBushels(booked)).toBeCloseTo(lotBushels(immediate.state), 6);
    expect(
      (booked.harvestLog?.[0] as { rotorLossPct?: number } | undefined)
        ?.rotorLossPct,
    ).toBe(
      (immediate.state.harvestLog?.[0] as { rotorLossPct?: number } | undefined)
        ?.rotorLossPct,
    );
  });

  test('CH-05 a full grain bin blocks both immediate and booked contractor harvests', () => {
    const base = withStand();
    const bin = base.structures.find(
      (structure) => structure.capacityUnit === 'bu',
    );
    if (bin === undefined) throw new Error('no bushel structure');
    const fullInventory = [
      ...base.inventory,
      {
        id: 'L-TEST-BIN-FULL',
        productId: 'corn',
        quantity: bin.capacity,
        unit: 'bu',
        valueCents: 460_000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: bin.id,
      },
    ];
    const state: FarmState = {
      ...base,
      inventory: fullInventory as FarmState['inventory'],
    };
    const immediate = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
    });
    expect(immediate.code).toBe('BIN_FULL');
    expect(immediate.state.finance.cashCents).toBe(state.finance.cashCents);
    expect(immediate.state.fields[0]?.cropStand?.stage).toBe('mature');
    const booked = settleDueContractorBookings(
      { ...state, scheduled: [dueBooking()] },
      clockAtTick(203),
      SEED,
      { crops: catalog.crops, grainHandling: catalog.grainHandling },
    );
    expect(booked.finance.cashCents).toBe(state.finance.cashCents);
    expect(booked.fields[0]?.cropStand?.stage).toBe('mature');
    expect(
      booked.notices.some(
        (notice) =>
          notice.code === 'BIN_FULL' && notice.id.includes(dueBooking().id),
      ),
    ).toBe(true);
  });

  test('CH-06 booked harvest persists a completed work order', () => {
    const state = { ...withStand(), scheduled: [dueBooking()] };
    const next = settleDueContractorBookings(state, clockAtTick(203), SEED, {
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    const order = next.workOrders.find(
      (candidate) => candidate.id === `WO-CONTRACTOR-${dueBooking().id}`,
    );
    expect(order).toBeDefined();
    expect(order?.status).toBe('complete');
    expect(order?.operation).toBe('harvest');
    expect(order?.effectData).toMatchObject({
      kind: 'harvest_crop',
      contractorCombine: true,
    });
  });
});

describe('CH-03/CH-04/CH-07/CH-08/CH-09 reporting authority regressions', () => {
  test('CH-03 observation booking quote uses the booking year', () => {
    const base = withStand();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 150, ticks: 0 },
      scheduled: [
        dueBooking({
          dueYearIndex: 1,
          contractorSpec: {
            service: 'combine_harvest',
            fieldId: 'F-001',
            weekIndex: 20,
            crewDays: 4,
            acres: 40,
            endDay: 145,
            ratePerAcreCents: 3500,
          },
        }),
      ],
    };
    const view = buildObservation(state, { seed: SEED }).contractor;
    const booking = view.bookings[0];
    const yearQuote = contractorWeekQuote(SEED, 'combine_harvest', 20, 1);
    const expectedRemaining = contractorAdjustedRemainingPct(
      yearQuote,
      contractorContext(state, 'combine_harvest', 20, 1),
    );
    expect(booking?.remainingCapacityPct).toBe(expectedRemaining);
  });

  test('CH-03 observation quote strip matches get_contractor_market', () => {
    const state = starter();
    const view = buildObservation(state, { seed: SEED }).contractor;
    const market = requireTool('get_contractor_market').invoke(
      state,
      {},
      { catalog, seed: SEED },
    );
    const marketRow = (
      market.data as {
        quotes: {
          service: string;
          weeks: { remainingCapacityPct: number; quotedRateCents: number }[];
        }[];
      }
    ).quotes.find((row) => row.service === 'combine_harvest');
    const observationWeek = view.quotes?.combineHarvest?.weeks[0];
    expect(observationWeek?.remainingCapacityPct).toBe(
      marketRow?.weeks[0]?.remainingCapacityPct,
    );
    expect(observationWeek?.quotedRateCents).toBe(
      marketRow?.weeks[0]?.quotedRateCents,
    );
  });

  test('CH-04 get_shared_market blocks agree on the same week', () => {
    const state = starter();
    const shared = requireTool('get_shared_market').invoke(
      state,
      { service: 'combine_harvest' },
      { catalog, seed: SEED },
    );
    const data = shared.data as {
      contractorCapacity: {
        service: string;
        remainingCapacityPct: number;
        quotedRateCents: number;
      }[];
      contractor: {
        weeks: { remainingCapacityPct: number; quotedRateCents: number }[];
      };
    };
    const capacity = data.contractorCapacity.find(
      (row) => row.service === 'combine_harvest',
    );
    expect(capacity?.remainingCapacityPct).toBe(
      data.contractor.weeks[0]?.remainingCapacityPct,
    );
    expect(capacity?.quotedRateCents).toBe(
      data.contractor.weeks[0]?.quotedRateCents,
    );
  });

  test('CH-07 observation falls back to the run weather seed', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      runConfig: { ...(base.runConfig ?? {}), weatherSeed: 'seed-xyz' },
    };
    const implicit =
      buildObservation(state).contractor?.quotes?.combineHarvest?.weeks;
    const explicit = buildObservation(state, { seed: 'seed-xyz' }).contractor
      ?.quotes?.combineHarvest?.weeks;
    expect(implicit?.map((week) => week.quotedRateCents)).toEqual(
      explicit?.map((week) => week.quotedRateCents),
    );
  });

  test('CH-08 CONTRACTOR_SERVICES delegates to CONTRACTOR_SERVICE_IDS', () => {
    expect([...CONTRACTOR_SERVICES]).toEqual([...CONTRACTOR_SERVICE_IDS]);
  });

  test('CH-09 the tenth week is outside the nine-week booking horizon', () => {
    const state = starter();
    const beyond = hire(state, {
      service: 'combine_harvest',
      fieldId: 'F-001',
      acres: 40,
      startDay: 1 + 9 * 7,
    });
    expect(beyond.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect((beyond.data as { horizonEndWeek: number }).horizonEndWeek).toBe(9);
  });
});
