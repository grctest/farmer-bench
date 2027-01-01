/**
 * Crew pools and labour-hour truth (P-03-4): the pool configuration readout
 * matches the engine, the work window is published, owner hours used and
 * remaining reconcile with capacity, and a haul-crew hire has no invented
 * gameplay effect beyond cost and standing.
 */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BASE_POOL_CREW_DAYS,
  CONTRACTOR_CANCELLATION_PCT,
  CONTRACTOR_SERVICE_IDS,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorContext,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../../src/farmbench/engine/contractor-capacity.ts';
import { settleDueContractorBookings } from '../../../src/farmbench/engine/coop-system.ts';
import { ORG_OWNER_ID } from '../../../src/farmbench/engine/delegation.ts';
import { HOURS_PER_ORDER_PHASE_TICK } from '../../../src/farmbench/engine/labor.ts';
import { ownerHoursStatusForState } from '../../../src/farmbench/engine/labor-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  ownerHoursAfterBinding,
  ownerHoursForState,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  activateWorkOrder,
  boundOperatorIds,
  createWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  type WorkWindowDay,
  workWindowGate,
} from '../../../src/farmbench/engine/work-windows.ts';
import {
  crewPoolStatus,
  recordedOnlyContractorBookingsForState,
  workWindowLabourStatus,
} from '../../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-crew-pools]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-crew-pools';

/** Looks up a registered tool or fails loudly. */
function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found;
}

/** Sets the clock day so the market week is deterministic. */
function withClockDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

/** Attaches one cached work-window day to the optional seam. */
function withWorkWindow(state: FarmState, today: WorkWindowDay): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, workWindow: { today } },
  };
}

/** Stamps owner hours worked today on the wellbeing seam. */
function withWorkedHours(
  state: FarmState,
  workedHoursToday: number,
): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing ?? {
    fatigue: 0,
    sleepDebt: 0,
    stress: 0,
    consecutiveWorkDays: 0,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      wellbeing: { ...wellbeing, workedHoursToday },
    },
  };
}

/** One till order bound to the owner, active or paused as requested. */
function ownerOrder(
  id: string,
  state: FarmState,
  status: 'active' | 'paused_weather' = 'active',
): WorkOrderState {
  const field = state.fields[0];
  const acres = field?.acres ?? 10;
  const order = createWorkOrder({
    id,
    operation: 'till',
    fieldId: field?.id ?? 'F-001',
    acres,
    plan: planOperation(
      { acres, widthM: 200, lengthM: acres * 160 },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
  });
  const bound = activateWorkOrder(
    reserveWorkOrder(order, 'tractor_test', ORG_OWNER_ID),
    0,
  );
  return status === 'active' ? bound : { ...bound, status: 'paused_weather' };
}

describe('crew pool configuration', () => {
  test('drilling and planting draw separate pools, matching the engine', () => {
    const state = withClockDay(buildStartingState(catalog), 43);
    const status = crewPoolStatus(state, SEED);
    expect(status.weekIndex).toBe(6);
    expect(status.configuration).toBe('split');
    expect(status.plantAndDrillSharePool).toBe(false);
    expect(status.services.length).toBe(CONTRACTOR_SERVICE_IDS.length);
    for (const row of status.services) {
      const quote = contractorWeekQuote(
        SEED,
        row.service,
        6,
        state.clock.yearIndex,
      );
      const context = contractorContext(
        state,
        row.service,
        6,
        state.clock.yearIndex,
      );
      expect(row.label.length).toBeGreaterThan(0);
      expect(row.poolCrewDays).toBe(quote.poolCrewDays);
      expect(row.bookedCrewDays).toBe(
        quote.bookedCrewDays + (context.bookedCrewDays ?? 0),
      );
      expect(row.remainingCapacityPct).toBe(
        contractorAdjustedRemainingPct(quote, context),
      );
      expect(row.availableCrewDays).toBe(
        contractorAvailableCrewDays(quote, context),
      );
      expect(row.quotedRateCents).toBe(
        contractorPriceRateCents(quote, context),
      );
    }
    expect(status.cancellationPct).toBe(CONTRACTOR_CANCELLATION_PCT);
    // The engine keeps one base pool entry per service; the seeded draw keys
    // on the service id, so the two quotes can never share a pool figure.
    expect(BASE_POOL_CREW_DAYS.plant).not.toBe(BASE_POOL_CREW_DAYS.drill);
    expect(status.plantPoolCrewDays).toBeGreaterThan(status.drillPoolCrewDays);
  });
});

describe('work window', () => {
  test('the cached engine window and outdoor gate are published', () => {
    const base = buildStartingState(catalog);
    const today: WorkWindowDay = {
      yearIndex: base.clock.yearIndex,
      day: base.clock.day,
      smokeIndex: 80,
      lightningWindow: false,
      restartDelayHours: 0,
    };
    const smoky = withWorkWindow(base, today);
    const status = workWindowLabourStatus(smoky);
    expect(status.tracked).toBe(true);
    expect(status.day).toBe(today.day);
    expect(status.smokeIndex).toBe(80);
    expect(status.gate).toEqual(workWindowGate(smoky, 'outdoor'));
    expect(status.gate.code).toBe('SMOKE_RESTRICTED');
    expect(status.gate.enablingTool).toBe('manage_work_windows');

    const stormy = withWorkWindow(base, {
      ...today,
      smokeIndex: 10,
      lightningWindow: true,
      restartDelayHours: 2,
    });
    const stormStatus = workWindowLabourStatus(stormy);
    expect(stormStatus.gate.code).toBe('LIGHTNING_WINDOW');
    expect(stormStatus.restartDelayHours).toBe(2);

    const untracked = workWindowLabourStatus(base);
    expect(untracked.tracked).toBe(false);
    expect(untracked.smokeIndex).toBe(0);
    expect(untracked.gate.code).toBe('OK');
  });
});

describe('owner hours', () => {
  test('used and remaining hours reconcile with scheduler capacity', () => {
    const base = withWorkedHours(buildStartingState(catalog), 8);
    const state: FarmState = {
      ...base,
      workOrders: [
        ownerOrder('WO-OWNER-ACTIVE', base),
        ownerOrder('WO-OWNER-WEATHER', base, 'paused_weather'),
      ],
    };
    const capacity = ownerHoursForState(state);
    const readout = ownerHoursStatusForState(state);
    expect(readout.ownerHoursUsed).toBe(8);
    expect(readout.ownerHoursUsed).toBe(capacity.ownerHoursUsed);
    expect(readout.ownerHoursBudget).toBe(capacity.ownerHoursBudget);
    expect(readout.ownerHoursCap).toBe(capacity.ownerHoursCap);
    expect(readout.remainingHours).toBe(
      capacity.ownerHoursCap - capacity.ownerHoursUsed,
    );
    expect(readout.remainingSustainableHours).toBe(
      capacity.ownerHoursBudget - capacity.ownerHoursUsed,
    );
    // Only orders that still hold an operator are charged; a weather pause
    // releases the hand even when the order still carries the operator id.
    const ownerOrders = boundOperatorIds(state.workOrders).filter(
      (operatorId) => operatorId === ORG_OWNER_ID,
    ).length;
    expect(ownerOrders).toBe(1);
    expect(readout.projectedHoursAfterBinding).toBe(
      capacity.ownerHoursUsed + HOURS_PER_ORDER_PHASE_TICK * (ownerOrders + 1),
    );
    expect(readout.projectedHoursAfterBinding).toBe(
      ownerHoursAfterBinding(state),
    );

    const result = tool('get_worker_exposure').invoke(
      state,
      { workerId: ORG_OWNER_ID },
      { seed: SEED },
    );
    expect(result.code).toBe('OK');
    const published = (
      result.data as {
        capacity: {
          ownerHours: {
            ownerHoursUsed: number;
            remainingHours: number;
            projectedHoursAfterBinding: number;
          };
        };
      }
    ).capacity.ownerHours;
    expect(published.ownerHoursUsed).toBe(readout.ownerHoursUsed);
    expect(published.remainingHours).toBe(readout.remainingHours);
    expect(published.projectedHoursAfterBinding).toBe(
      readout.projectedHoursAfterBinding,
    );
  });
});

describe('haul crew hire', () => {
  test('cost and standing only: no grain moved and no field effect', () => {
    const base = buildStartingState(catalog);
    const hire = tool('hire_contractor');
    const booked = hire.invoke(
      base,
      {
        service: 'hauling',
        fieldId: base.fields[0]?.id,
        bookOnly: true,
        startDay: base.clock.day + 5,
      },
      { catalog, seed: SEED },
    );
    expect(booked.code).toBe('OK');
    const bookedData = booked.data as Record<string, unknown>;
    expect(bookedData['recordedOnly']).toBe(true);
    expect(bookedData['nextEnablingTool']).toBe('haul_load');
    const item = booked.state.scheduled.find(
      (candidate) => candidate.kind === 'contractor_booking',
    );
    if (item === undefined) throw new Error('no contractor booking persisted');
    expect(item.effectKind).toBe('recorded_only');
    expect(
      recordedOnlyContractorBookingsForState(booked.state).map(
        (row) => row.bookingId,
      ),
    ).toContain(item.id);

    const inventoryBefore = booked.state.inventory;
    const fieldsBefore = booked.state.fields;
    const cashBefore = booked.state.finance.cashCents;
    const standingBefore = getCounterpartyReputation(
      booked.state,
      'contractor',
    ).score;
    const settled = settleDueContractorBookings(
      booked.state,
      { ...booked.state.clock, day: base.clock.day + 5 },
      SEED,
    );
    expect(settled.inventory).toEqual(inventoryBefore);
    expect(settled.fields).toEqual(fieldsBefore);
    expect(settled.finance.cashCents).toBe(
      cashBefore - (item.amountCents ?? 0),
    );
    expect(getCounterpartyReputation(settled, 'contractor').score).toBe(
      standingBefore + 2,
    );
    expect(settled.scheduled.some((row) => row.id === item.id)).toBe(false);

    // Immediate hire requires a named lot and bushels for the distance basis,
    // but the crew still moves no grain: the lot is untouched afterwards.
    const lot = {
      id: 'L-HAUL-TEST',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 250_000,
    };
    const withLot: FarmState = { ...base, inventory: [...base.inventory, lot] };
    const immediate = hire.invoke(
      withLot,
      {
        service: 'hauling',
        fieldId: base.fields[0]?.id,
        lotId: lot.id,
        bushels: 100,
      },
      { catalog, seed: SEED },
    );
    expect(immediate.code).toBe('OK');
    expect((immediate.data as Record<string, unknown>)['recordedOnly']).toBe(
      true,
    );
    expect(
      immediate.state.inventory.find((row) => row.id === lot.id)?.quantity,
    ).toBe(500);
  });

  test('next-year bookings are compared on absolute days', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 350 } };
    const hire = tool('hire_contractor');
    const fieldId = state.fields[0]?.id;
    const current = hire.invoke(
      state,
      {
        service: 'hauling',
        fieldId,
        bookOnly: true,
        startDay: 355,
        endDay: 365,
      },
      { catalog, seed: SEED },
    );
    expect(current.code).toBe('OK');
    // Day 5 rolls to next year: a window that stays inside the nine-week
    // booking horizon is accepted and stamped with the next year index.
    const nextYear = hire.invoke(
      current.state,
      {
        service: 'hauling',
        fieldId,
        bookOnly: true,
        startDay: 5,
        endDay: 10,
      },
      { catalog, seed: SEED },
    );
    expect(nextYear.code).toBe('OK');
    const nextYearItem = nextYear.state.scheduled.find(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.contractorSpec?.startDay === 5,
    );
    expect(nextYearItem?.dueYearIndex).toBe(1);
  });

  test('a next-year booking beyond the eight-week horizon is refused', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = { ...base, clock: { ...base.clock, day: 300 } };
    const refused = tool('hire_contractor').invoke(
      state,
      {
        service: 'hauling',
        fieldId: state.fields[0]?.id,
        bookOnly: true,
        startDay: 10,
      },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('CONTRACTOR_UNAVAILABLE');
  });
});
