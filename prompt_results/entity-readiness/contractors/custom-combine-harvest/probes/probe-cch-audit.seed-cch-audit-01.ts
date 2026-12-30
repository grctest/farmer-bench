/**
 * Fixed-seed probe for the custom combine-harvest contractor audit
 * (`prompts/plan-prompt/contractors-01-custom-combine-harvest.md`).
 *
 * Seed: `cch-audit-01`; ruleset: default `createRun` config; opening scenario:
 * `createRun({ seed: 'cch-audit-01' })` (fresh 365-day crop year, week 30 in
 * March); horizon probed: days 1..104 only. No model provider, no `bun test`.
 *
 * Run from the repository root:
 *   bun prompt_results/entity-readiness/contractors/custom-combine-harvest/probes/probe-cch-audit.seed-cch-audit-01.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import {
  cancellationPenaltyCents,
  contractorBookedShare,
  contractorPoolCrewDays,
  contractorQuotedRateCents,
  reputationAdjustedContractorCapacityPct,
} from '../../../../../src/farmbench/engine/contractor-capacity.ts';
import { contractorRate } from '../../../../../src/farmbench/engine/commercial-helpers.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const SEED = 'cch-audit-01';
const out: Record<string, unknown> = {};

// ---------------------------------------------------------------- 1. pure anchors
out.pure = {
  pool_week30: contractorPoolCrewDays(SEED, 'combine_harvest', 30),
  pool_week27: contractorPoolCrewDays(SEED, 'combine_harvest', 27),
  pool_week33: contractorPoolCrewDays(SEED, 'combine_harvest', 33),
  pool_week0: contractorPoolCrewDays(SEED, 'combine_harvest', 0),
  bookedShare: {
    week0: Number(contractorBookedShare(SEED, 'combine_harvest', 0).toFixed(3)),
    week27: Number(contractorBookedShare(SEED, 'combine_harvest', 27).toFixed(3)),
    week30: Number(contractorBookedShare(SEED, 'combine_harvest', 30).toFixed(3)),
    week33: Number(contractorBookedShare(SEED, 'combine_harvest', 33).toFixed(3)),
  },
  rate_3500_at_100pct: contractorRate(3500, 100),
  rate_3500_at_50pct: contractorRate(3500, 50),
  rate_3500_at_0pct: contractorRate(3500, 1),
  rate_ceiling_8750: contractorRate(3500, 0.0001),
  quoted: contractorQuotedRateCents(3500, 45.45),
  reputation_capacity: {
    score0: reputationAdjustedContractorCapacityPct(50, 0),
    score50: reputationAdjustedContractorCapacityPct(50, 50),
    score100: reputationAdjustedContractorCapacityPct(50, 100),
  },
  penalty_140000: cancellationPenaltyCents(140000),
};

// ---------------------------------------------------------------- 2. discovery
const run = await createRun({ seed: SEED });
const session = createSession(run);
const status = await invokeTool(session, 'get_machinery_status', {});
const statusData = status.data as Record<string, unknown>;
const statusContractor = statusData['contractor'] as Record<string, unknown>;
const statusQuotes = statusContractor['quotes'] as Record<string, unknown>[];
const combineQuote =
  statusQuotes.find((row) => row['service'] === 'combine_harvest') ?? {};
const combineWeeks = (combineQuote['weeks'] as Record<string, unknown>[]) ?? [];
out.discovery = {
  statusCode: status.code,
  machineryStatusWeekCount: combineWeeks.length,
  firstWeek: combineWeeks[0]?.['weekIndex'] ?? null,
  peakWeek: (combineQuote['weeks'] as Record<string, unknown>[]).length === 0
    ? null
    : null,
  firstRow: combineWeeks[0] === undefined ? null : {
    weekIndex: combineWeeks[0]['weekIndex'],
    poolCrewDays: combineWeeks[0]['poolCrewDays'],
    bookedCrewDays: combineWeeks[0]['bookedCrewDays'],
    remainingCapacityPct: combineWeeks[0]['remainingCapacityPct'],
    quotedRateCents: combineWeeks[0]['quotedRateCents'],
    availableCrewDays: combineWeeks[0]['availableCrewDays'],
  },
};

const shared = await invokeTool(session, 'get_shared_market', {
  service: 'combine_harvest',
});
const sharedData = shared.data as Record<string, unknown>;
const capRows = (sharedData['contractorCapacity'] as Record<string, unknown>[]) ?? [];
const capRow = capRows.find((row) => row['service'] === 'combine_harvest');
const sharedContractor = sharedData['contractor'] as Record<string, unknown>;
const sharedWeeks = (sharedContractor['weeks'] as Record<string, unknown>[]) ?? [];
out.discovery.sharedMarket = {
  code: shared.code,
  contractorSource: sharedData['contractorSource'],
  contractorCapacityCombine: capRow === undefined ? null : {
    weekIndex: capRow['weekIndex'],
    remainingCapacityPct: capRow['remainingCapacityPct'],
    quotedRateCents: capRow['quotedRateCents'],
  },
  contractorWeeksCombineFirst: sharedWeeks[0] === undefined ? null : {
    weekIndex: sharedWeeks[0]['weekIndex'],
    remainingCapacityPct: sharedWeeks[0]['remainingCapacityPct'],
    quotedRateCents: sharedWeeks[0]['quotedRateCents'],
  },
};

const observation = buildObservation(run.state, {
  seed: run.seed,
  phase: run.state.clock.phase,
}) as unknown as Record<string, unknown>;
const obsContractor = observation['contractor'] as Record<string, unknown> | undefined;
const obsQuotes = (obsContractor?.['quotes'] ?? {}) as Record<string, unknown>;
const obsCombine = (obsQuotes['combineHarvest'] ?? {}) as Record<string, unknown>;
const obsWeeks = (obsCombine['weeks'] as Record<string, unknown>[]) ?? [];
out.discovery.observationCombineWeek0 =
  obsWeeks[0] === undefined
    ? null
    : {
        weekIndex: obsWeeks[0]['weekIndex'],
        remainingCapacityPct: obsWeeks[0]['remainingCapacityPct'],
        availableCrewDays: obsWeeks[0]['availableCrewDays'],
        quotedRateCents: obsWeeks[0]['quotedRateCents'],
      };

// ---------------------------------------------------------------- 3. immature stand immediate hire
const immature = await invokeTool(session, 'hire_contractor', {
  service: 'combine_harvest',
  fieldId: 'F-001',
});
out.immatureImmediate = {
  code: immature.code,
  data: immature.data,
};

// ---------------------------------------------------------------- 4. booking + cancellation via dispatcher
const matureSession = createSession(await createRun({ seed: SEED }));
const base = matureSession.run.state;
const field = base.fields[0];
if (field === undefined) throw new Error('no starting field');
const stand = {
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
  stage: 'mature' as const,
  biologicalYieldPerAcre: 150,
};
const day = 100;
matureSession.run = {
  ...matureSession.run,
  state: {
    ...base,
    clock: { ...base.clock, day, ticks: (day - 1) * 4 },
    fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
  },
} as typeof matureSession.run;

const cashBeforeBooking = matureSession.run.state.finance.cashCents;
const booking = await invokeTool(matureSession, 'hire_contractor', {
  service: 'combine_harvest',
  fieldId: 'F-001',
  bookOnly: true,
  startDay: day + 2,
});
const bookData = booking.data as Record<string, unknown>;
const bookingId = bookData['bookingId'] as string;
const cashAfterBooking = matureSession.run.state.finance.cashCents;
const repBeforeCancel =
  matureSession.run.state.reputation?.counterparties['contractor']?.score ?? 50;

const cancel = await invokeTool(matureSession, 'cancel_contractor_booking', {
  bookingId,
});
const cancelData = cancel.data as Record<string, unknown>;
const cashAfterCancel = matureSession.run.state.finance.cashCents;
const repAfterCancel =
  matureSession.run.state.reputation?.counterparties['contractor']?.score ?? 50;
const remainingBookings = matureSession.run.state.scheduled.filter(
  (item) => item.kind === 'contractor_booking',
).length;

out.bookingCycle = {
  bookingCode: booking.code,
  bookingId,
  weekIndex: bookData['weekIndex'],
  quotedRatePerAcre: bookData['quotedRatePerAcre'],
  lockedCostCents: bookData['lockedCostCents'],
  penaltyQuoted: bookData['cancellationPenaltyCents'],
  cashDeltaOnBook: cashAfterBooking - cashBeforeBooking,
  cancelCode: cancel.code,
  cancelPenaltyCents: cancelData['penaltyCents'],
  cashDeltaOnCancel: cashAfterCancel - cashAfterBooking,
  reputationBeforeCancel: repBeforeCancel,
  reputationAfterCancel: repAfterCancel,
  remainingBookings,
};

console.log(JSON.stringify(out, null, 2));
