/**
 * Minimal fixed-seed public-dispatcher probe for the custom grain-hauling audit.
 *
 * Scenario: FarmBench starting farm, seed `contractors-custom-hauling-probe-2026-12-28`,
 * standard catalog/ruleset, Morning phase, year 0. Calls only public dispatcher
 * tools (plus read-only engine helpers for one capacity comparison). No live
 * model provider and no test suite is run.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { getCounterpartyReputation } from '../../../../../src/farmbench/engine/reputation.ts';
import {
  bookContractor,
  contractorAdjustedRemainingPct,
  contractorWeekQuote,
} from '../../../../../src/farmbench/engine/contractor-capacity.ts';
import { contractorContext } from '../../../../../src/farmbench/tools/registry/machinery/hire-contractor.ts';
import { accountBalanceCents } from '../../../../../src/farmbench/engine/ledger.ts';

const SEED = 'contractors-custom-hauling-probe-2026-12-28';
const catalog = await loadCatalogBundle();

function pickHauling(quotes: readonly any[]): any {
  return quotes.find((quote) => quote.service === 'hauling');
}

function summarizeWeek(week: any): Record<string, unknown> {
  return {
    weekIndex: week?.weekIndex,
    poolCrewDays: week?.poolCrewDays,
    seededBookedCrewDays: week?.seededBookedCrewDays,
    bookedCrewDays: week?.bookedCrewDays,
    remainingCapacityPct: week?.remainingCapacityPct,
    availableCrewDays: week?.availableCrewDays,
    quotedRateCents: week?.quotedRateCents,
  };
}

async function fresh(seed = SEED, mutate?: (state: any) => any) {
  const run = await createRun({ seed, catalog });
  const state = mutate === undefined ? run.state : mutate(run.state);
  const session = createSession({ ...run, state });
  return session;
}

function addGrainLot(state: any, id = 'L-PROBE-HAUL', quantity = 1000): any {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id,
        productId: 'corn',
        quantity,
        unit: 'bu',
        valueCents: quantity * 100,
      },
    ],
  };
}

const report: Record<string, unknown> = { seed: SEED, ruleset: 'standard' };

// 1. Discovery: market, machinery status, shared market.
{
  const session = await fresh();
  const market = await invokeTool(session, 'get_contractor_market', {});
  const hauling = pickHauling((market.data as any).quotes);
  const status = await invokeTool(session, 'get_machinery_status', {});
  const statusHauling = pickHauling(
    (status.data as any).contractor.quotes,
  );
  const shared = await invokeTool(session, 'get_shared_market', {
    service: 'hauling',
  });
  report.discovery = {
    marketCode: market.code,
    marketWeekCount: (market.data as any).weekCount,
    haulingWeeks: hauling?.weeks?.length,
    firstWeek: (market.data as any).firstWeek,
    firstWeekSnapshot: summarizeWeek(hauling?.weeks?.[0]),
    nextWeekWithCapacity: hauling?.nextWeekWithCapacity,
    machineryStatusCode: status.code,
    machineryHaulingWeeks: statusHauling?.weeks?.length,
    machineryHaulingFirstWeek: summarizeWeek(statusHauling?.weeks?.[0]),
    sharedCode: shared.code,
    contractorSource: (shared.data as any).contractorSource,
    sharedService: (shared.data as any).contractor?.service,
    sharedWeeks: (shared.data as any).contractor?.weeks?.length,
    sharedHaulingCapacity: (
      (shared.data as any).contractorCapacity as any[]
    )?.find((row) => row.service === 'hauling'),
    contractScore: (shared.data as any).contractor?.contractorScore,
  };
}

// 2. Booked hauling hire, persisted recorded-only rows and observation disclosure.
{
  const session = await fresh();
  const stateBefore = session.run.state;
  const fieldId = stateBefore.fields[0]?.id;
  const startDay = stateBefore.clock.day + 2;
  const booking = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay,
    bookOnly: true,
  });
  const item = session.run.state.scheduled.find(
    (candidate) => candidate.kind === 'contractor_booking',
  );
  const observation = buildObservation(session.run.state, {
    seed: SEED,
    catalog,
  });
  report.bookedHire = {
    code: booking.code,
    data: booking.data,
    scheduledItem: item
      ? {
          id: item.id,
          effectKind: item.effectKind,
          productId: item.productId,
          supplierId: item.supplierId,
          acres: item.acres,
          quantity: item.quantity,
          weekIndex: item.weekIndex,
          amountCents: item.amountCents,
          ratePerAcreCents: item.ratePerAcreCents,
          contractorSpec: item.contractorSpec,
        }
      : null,
    observationBooking: (observation.contractor.bookings as any[])[0],
    observationAllowExternalLabor: (observation as any).allowExternalLabor,
    observationHaulingWeeks: (observation.contractor.quotes as any)?.hauling
      ?.weeks?.length,
    observationContractorScore: observation.contractor.contractorScore,
    observationAllocationFactor: observation.contractor.contractorAllocationFactor,
  };

  if (item !== undefined) {
    const standingBefore = getCounterpartyReputation(
      session.run.state,
      'contractor',
    ).score;
    const postingsBefore = session.run.state.ledger.postings.length;
    const cancel = await invokeTool(session, 'cancel_contractor_booking', {
      bookingId: item.id,
    });
    const standingAfter = getCounterpartyReputation(
      session.run.state,
      'contractor',
    ).score;
    report.cancellation = {
      code: cancel.code,
      data: cancel.data,
      standingBefore,
      standingAfter,
      scheduledRemaining: session.run.state.scheduled.filter(
        (candidate) => candidate.kind === 'contractor_booking',
      ).length,
      ledgerPostingsDelta:
        session.run.state.ledger.postings.length - postingsBefore,
      cashAfter: session.run.state.finance.cashCents,
    };
  }
}

// 3. Productless immediate haul refusal and controlled immediate haul (no grain movement).
{
  const session = await fresh(SEED);
  const fieldId = session.run.state.fields[0]?.id;
  const refusal = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    acres: 10,
  });
  report.productlessImmediateHaul = {
    code: refusal.code,
    data: refusal.data,
  };

  const withLot = await fresh(SEED, (state) => addGrainLot(state));
  const fieldWithLot = withLot.run.state.fields[0]?.id;
  const beforeInventory = JSON.stringify(
    withLot.run.state.inventory.map((lot) => ({
      id: lot.id,
      quantity: lot.quantity,
      unit: lot.unit,
    })),
  );
  const beforeCash = withLot.run.state.finance.cashCents;
  const beforePostings = withLot.run.state.ledger.postings.length;
  const beforeTickets = withLot.run.state.elevator?.tickets ?? 0;
  const immediate = await invokeTool(withLot, 'hire_contractor', {
    service: 'hauling',
    fieldId: fieldWithLot,
    lotId: 'L-PROBE-HAUL',
    bushels: 500,
    acres: 10,
    dest: 'elevator',
  });
  const afterInventory = JSON.stringify(
    withLot.run.state.inventory.map((lot) => ({
      id: lot.id,
      quantity: lot.quantity,
      unit: lot.unit,
    })),
  );
  report.immediateHaul = {
    code: immediate.code,
    data: immediate.data,
    inventoryUnchanged: beforeInventory === afterInventory,
    receivedLotMinted: withLot.run.state.inventory.some((lot) =>
      lot.id.endsWith('-ELEV'),
    ),
    ledgerPostingsDelta:
      withLot.run.state.ledger.postings.length - beforePostings,
    cashDelta: withLot.run.state.finance.cashCents - beforeCash,
    elevatorTicketsDelta:
      (withLot.run.state.elevator?.tickets ?? 0) - beforeTickets,
    contractorCashAccount: accountBalanceCents(
      withLot.run.state.ledger,
      'cash',
    ),
  };
}

// 4. Quote consistency after standing/own-bookings at the hauling peak week.
{
  const session = await fresh(SEED, (state) => {
    const shifted = {
      ...state,
      clock: { yearIndex: 0, day: 218, phase: 'morning', ticks: 868 },
    };
    return addGrainLot(shifted);
  });
  const fieldId = session.run.state.fields[0]?.id;
  const firstHire = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    lotId: 'L-PROBE-HAUL',
    bushels: 100,
    acres: 10,
  });
  const afterFirstScore = getCounterpartyReputation(
    session.run.state,
    'contractor',
  ).score;
  const marketAfter = await invokeTool(session, 'get_contractor_market', {});
  const haulingAfter = pickHauling((marketAfter.data as any).quotes);
  const marketWeek0 = haulingAfter?.weeks?.[0];
  const booking = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay: 219,
    bookOnly: true,
  });
  report.quoteConsistency = {
    clockDay: session.run.state.clock.day,
    firstHireCode: firstHire.code,
    standingAfterFirstHire: afterFirstScore,
    marketWeek0: summarizeWeek(marketWeek0),
    bookingCode: booking.code,
    bookingData: booking.data,
    marketQuoteCents: marketWeek0?.quotedRateCents,
    chargedQuoteCents: (booking.data as any)?.quotedRatePerAcre,
    chargedRateCents: (booking.data as any)?.ratePerAcre,
  };
}

// 5. NPC-arena share in published capacity vs the engine booking gate.
{
  const session = await fresh();
  const market = await invokeTool(session, 'get_contractor_market', {});
  const hauling = pickHauling((market.data as any).quotes);
  const week = hauling?.weeks?.[1];
  const weekIndex = week?.weekIndex ?? 1;
  const ctx = contractorContext(
    session.run.state,
    'hauling',
    weekIndex,
    session.run.state.clock.yearIndex,
  );
  const rawQuote = contractorWeekQuote(
    SEED,
    'hauling',
    weekIndex,
    session.run.state.clock.yearIndex,
  );
  const noNpcRemaining = contractorAdjustedRemainingPct(rawQuote, {
    contractorScore: ctx.contractorScore,
  });
  const requested = (week?.availableCrewDays ?? 0) + 1;
  const attempt = bookContractor({
    seed: SEED,
    service: 'hauling',
    weekIndex,
    crewDays: requested,
    yearIndex: session.run.state.clock.yearIndex,
    bookedCrewDaysForWeek: () => 0,
    contractorScore: ctx.contractorScore,
  });
  report.npcShare = {
    weekIndex,
    poolCrewDays: week?.poolCrewDays,
    publishedRemainingCapacityPct: week?.remainingCapacityPct,
    publishedAvailableCrewDays: week?.availableCrewDays,
    npcBookedSharePct: ctx.npcBookedSharePct,
    remainingWithoutNpcShare: noNpcRemaining,
    bookingAttemptCrewDays: requested,
    bookingAttemptOk: attempt.ok,
    bookingAttemptCode: attempt.ok ? 'OK' : attempt.code,
  };
}

// 6. Horizon boundary (8-week published surface) and endDay overhang.
{
  const beyond = await fresh();
  const fieldId = beyond.run.state.fields[0]?.id;
  const beyondResult = await invokeTool(beyond, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay: 57,
    bookOnly: true,
  });
  const overhang = await fresh();
  const overhangField = overhang.run.state.fields[0]?.id;
  const overhangResult = await invokeTool(overhang, 'hire_contractor', {
    service: 'hauling',
    fieldId: overhangField,
    startDay: 8,
    endDay: 120,
    acres: 40,
    bookOnly: true,
  });
  report.horizon = {
    beyondEightWeeks: {
      code: beyondResult.code,
      data: beyondResult.data,
    },
    endDayOverhang: {
      code: overhangResult.code,
      data: overhangResult.data,
      scheduledWindow:
        overhang.run.state.scheduled.find(
          (candidate) => candidate.kind === 'contractor_booking',
        )?.contractorSpec ?? null,
    },
  };
}

// 7. Night settlement of a recorded-only hauling booking (honour + expense once).
{
  const session = await fresh();
  const fieldId = session.run.state.fields[0]?.id;
  const booking = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay: 5,
    bookOnly: true,
  });
  const booked = session.run.state.scheduled.find(
    (candidate) => candidate.kind === 'contractor_booking',
  );
  const standingBefore = getCounterpartyReputation(
    session.run.state,
    'contractor',
  ).score;
  const expenseBefore = accountBalanceCents(
    session.run.state.ledger,
    'contractor_expense',
  );
  const cashBefore = session.run.state.finance.cashCents;
  const postingsBefore = session.run.state.ledger.postings.length;
  // Put the farm on the due day's Night phase, then close the Night tick.
  session.run.state = {
    ...session.run.state,
    clock: { yearIndex: 0, day: 5, phase: 'night', ticks: 19 },
  };
  const settle = await invokeTool(session, 'end_phase', {});
  const settledNotice = session.run.state.notices.find(
    (notice) => notice.code === 'CONTRACTOR_BOOKING_SETTLED',
  );
  report.nightSettlement = {
    bookingCode: booking.code,
    bookedId: booked?.id,
    bookedCostCents: booked?.amountCents,
    settleCode: settle.code,
    standingBefore,
    standingAfter: getCounterpartyReputation(
      session.run.state,
      'contractor',
    ).score,
    expenseDelta:
      accountBalanceCents(
        session.run.state.ledger,
        'contractor_expense',
      ) - expenseBefore,
    cashDelta: session.run.state.finance.cashCents - cashBefore,
    ledgerPostingsDelta:
      session.run.state.ledger.postings.length - postingsBefore,
    scheduledRemaining: session.run.state.scheduled.filter(
      (candidate) => candidate.kind === 'contractor_booking',
    ).length,
    settledNoticeMessage: settledNotice?.message ?? null,
    inventoryCount: session.run.state.inventory.length,
  };
}

console.log(JSON.stringify(report, null, 2));
