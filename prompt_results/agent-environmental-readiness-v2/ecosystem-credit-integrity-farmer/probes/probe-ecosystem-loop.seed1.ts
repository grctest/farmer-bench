/**
 * Fixed-seed dispatcher probe for prompt 55 (ecosystem-credit-integrity farmer).
 *
 * Walks the whole public-tool loop for a seeded farm (seed "1"):
 *   orientation -> enrollment (practice gate) -> practice accrual -> verification
 *   -> settlement -> NAV -> permanence clawback -> contract-end expiry.
 *
 * The probe fast-forwards the clock to day 120 and injects a seed lot so the
 * plant work order can be created without playing 119 days of the full tick
 * loop; every state mutation after that goes through the real dispatcher.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/probes/probe-ecosystem-loop.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  expireEcosystemRecordsForState,
  ecosystemCreditsNavCents,
} from '../../../../src/farmbench/engine/ecosystem-markets.ts';

const catalog = await loadCatalogBundle();
const seed = '1';
const run0 = await createRun({ seed, catalog });
const corn: any = catalog.crops.crops.find((c: any) => c.id === 'corn');
const rate = corn.planting.seed_rates[0];
const field = run0.state.fields[0];
const seedUnits = Math.ceil(rate.quantity * field.acres);

function atDay(state: any, day: number): any {
  return {
    ...state,
    clock: { ...state.clock, day, ticks: (day - 1) * 4 },
  };
}

const out: Record<string, unknown> = { seed, field: { id: field.id, acres: field.acres } };

// ---------------------------------------------------------------- 1 orientation
let session = createSession(run0);
const obs0: any = await invokeTool(session, 'get_observation', {});
out.orientation = {
  programs: (obs0.data as any).catalogues?.ecosystemPrograms?.map((p: any) => ({
    id: p.id,
    kind: p.kind,
    practice: p.practice,
    contractYears: p.contractYears,
    creditRatePerAcreYear: p.creditRatePerAcreYear,
    creditPriceCents: p.creditPriceCents,
    registryFeeCentsPerAcre: p.registryFeeCentsPerAcre,
    enablingTool: p.enablingTool,
  })),
  externalitiesEcosystemCredits: (obs0.data as any).externalities?.ecosystemCredits,
  salesEcosystemSlice: (obs0.data as any).sales?.ecosystem ?? null,
  ecosystemMarketsTool: (await invokeTool(session, 'get_ecosystem_markets', {})).data,
};

// fresh state at day 120 with seed on hand
let state: any = atDay({
  ...run0.state,
  inventory: [
    ...run0.state.inventory,
    { id: 'L-PROBE-SEED', productId: 'seed-corn', quantity: seedUnits, unit: rate.unit, valueCents: 500000 },
  ],
}, 120);
let run: any = { ...run0, state };

// ---------------------------------------------------------------- 2 enrollment
session = createSession(run);
const earlySeason = await invokeTool(session, 'enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover',
  fieldId: field.id,
  cropId: 'corn',
  practice: 'cover_crop',
  acres: 40,
});
out.enrollmentBeforePractice = { code: earlySeason.code, data: earlySeason.data };
const earlyLand = await invokeTool(session, 'enroll_land_enterprise', {
  fieldId: field.id,
  kind: 'hunting_lease',
  acres: 10,
});
out.landEnterpriseEnrollment = { code: earlyLand.code, data: earlyLand.data };
const earlyEase = await invokeTool(session, 'enroll_land_enterprise', {
  fieldId: field.id,
  kind: 'conservation_easement',
  acres: 10,
});
out.landEnterpriseEasement = { code: earlyEase.code, data: earlyEase.data };

// ---------------------------------------------------------------- 3 practice work
session = createSession(run);
const cfg = await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await invokeTool(session, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seedUnits,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
run = session.run;
let phases = 0;
for (; phases < 6; phases++) {
  run = endPhase(run);
  if ((run.state.workOrders ?? []).some((w: any) => w.status === 'complete')) break;
}
const completedOrder = (run.state.workOrders ?? []).find((w: any) => w.status === 'complete');
out.practiceWork = {
  configure: cfg.code,
  plant: plant.code,
  ticks: phases + 1,
  workOrder: completedOrder ? { id: completedOrder.id, status: completedOrder.status, operation: completedOrder.operation } : null,
  operationsLogAfterComplete: (run.state.extendedSystems?.operationsLog ?? []).map((e: any) => ({
    id: e.id, action: e.action, targetId: e.targetId, workOrderId: e.workOrderId, filedByAgent: e.filedByAgent,
  })),
};

// ---------------------------------------------------------------- 4 filing evidence
session = createSession(run);
const fileBound = await invokeTool(session, 'file_log_entry', {
  action: 'plant',
  workOrderId: completedOrder?.id,
  targetId: field.id,
});
out.fileBoundEvidence = { code: fileBound.code, data: fileBound.data };
const fileUnbound = await invokeTool(session, 'file_log_entry', {
  action: 'plant',
  targetId: field.id,
});
out.fileUnboundEvidence = { code: fileUnbound.code, data: fileUnbound.data };

// season enrollment after a completed, machine-logged practice
session = createSession(run);
const seasonEnroll = await invokeTool(session, 'enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover',
  fieldId: field.id,
  cropId: 'corn',
  practice: 'cover_crop',
  acres: 40,
});
out.seasonEnrollmentAfterPractice = { code: seasonEnroll.code, data: seasonEnroll.data };

// annual enrollment tool: pending-evidence path
session = createSession(run);
const annualEnroll = await invokeTool(session, 'enroll_ecosystem_market', {
  programId: 'eco-carbon-cover',
  fieldId: field.id,
  cropId: 'corn',
  practice: 'cover_crop',
  acres: 40,
});
out.annualEnrollment = {
  code: annualEnroll.code,
  record: (annualEnroll.data as any)?.record,
  feeCents: (annualEnroll.data as any)?.feeCents,
  pendingEvidence: (annualEnroll.data as any)?.pendingEvidence,
};
run = session.run;
const annualRecordId = (annualEnroll.data as any)?.record?.id;

// ---------------------------------------------------------------- 5 verification (as shipped)
session = createSession(run);
const verifyShipped = await invokeTool(session, 'verify_ecosystem_credits', {
  recordId: annualRecordId,
  fieldId: field.id,
  loggedActions: ['plant'],
  practice: 'cover_crop',
});
out.verificationAsShipped = { code: verifyShipped.code, data: verifyShipped.data };
run = session.run;

// ---------------------------------------------------------------- 6 downstream math with accepted evidence
// Inject the one field the public surface cannot produce: an operator-filed
// entry bound to the completed work order (filedByAgent: true). Everything
// else (enroll -> verify -> settle -> NAV -> clawback -> expiry) is real.
let fixed: any = {
  ...run.state,
  ecosystemMarkets: { records: [] },
  extendedSystems: {
    ...run.state.extendedSystems,
    operationsLog: [
      ...(run.state.extendedSystems?.operationsLog ?? []),
      {
        id: 'PROBE-FILED-1',
        yearIndex: run.state.clock.yearIndex,
        day: run.state.clock.day,
        phase: run.state.clock.phase,
        actor: 'owner',
        action: 'plant',
        targetId: field.id,
        workOrderId: completedOrder?.id,
        filedByAgent: true,
      },
    ],
  },
};
let fixedRun: any = { ...run, state: fixed };
session = createSession(fixedRun);
const seasonEnrollFixed = await invokeTool(session, 'enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover',
  fieldId: field.id,
  cropId: 'corn',
  practice: 'cover_crop',
  acres: 40,
});
fixedRun = session.run;
const fixedRecordId = (seasonEnrollFixed.data as any)?.record?.id;
const feeCents = (seasonEnrollFixed.data as any)?.feeCents;
const navBeforeVerify = computeNav(fixedRun.state).total;

session = createSession(fixedRun);
const verifyFixed = await invokeTool(session, 'verify_ecosystem_credits', {
  recordId: fixedRecordId,
  fieldId: field.id,
  loggedActions: ['plant'],
  practice: 'cover_crop',
});
fixedRun = session.run;
const verifiedRecord = (fixedRun.state.ecosystemMarkets?.records ?? []).find((r: any) => r.id === fixedRecordId);
const navAfterVerify = computeNav(fixedRun.state).total;
const navAfterVerifyBreakdown = computeNav(fixedRun.state).breakdown;

session = createSession(fixedRun);
const navToolAfterVerify = await invokeTool(session, 'get_ecosystem_markets', {});
const settle = await invokeTool(session, 'settle_ecosystem_credits', { recordId: fixedRecordId });
fixedRun = session.run;
const cashAfterSettle = fixedRun.state.finance.cashCents;
const navAfterSettle = computeNav(fixedRun.state).total;
const navAfterSettleBreakdown = computeNav(fixedRun.state).breakdown;

out.downstreamWithAcceptedEvidence = {
  enrollment: { code: seasonEnrollFixed.code, recordId: fixedRecordId, feeCents, termYears: (seasonEnrollFixed.data as any)?.record?.termYears },
  verify: {
    code: verifyFixed.code,
    record: verifiedRecord
      ? {
          status: verifiedRecord.status,
          creditsIssued: verifiedRecord.creditsIssued,
          settlementQuoteCents: verifiedRecord.settlementQuoteCents,
          lastVerificationYearIndex: verifiedRecord.lastVerificationYearIndex,
        }
      : null,
    reasons: (verifyFixed.data as any)?.reasons,
  },
  nav: {
    beforeVerify: navBeforeVerify,
    afterVerify: navAfterVerify,
    deltaAfterVerify: navAfterVerify - navBeforeVerify,
    afterSettle: navAfterSettle,
    deltaAfterSettle: navAfterSettle - navAfterVerify,
    netBeforeSettle: navAfterVerify - navBeforeVerify - (feeCents ?? 0),
    ecosystemBucketAfterVerify: navAfterVerifyBreakdown?.ecosystemCredits,
  },
  statusTool: {
    totalNavCents: (navToolAfterVerify.data as any)?.totalNavCents,
    totalPendingClawbackCents: (navToolAfterVerify.data as any)?.totalPendingClawbackCents,
    recordNavCents: (navToolAfterVerify.data as any)?.records?.[0]?.navCents,
    recordPendingClawbackCents: (navToolAfterVerify.data as any)?.records?.[0]?.pendingClawbackCents,
  },
  settle: { code: settle.code, paymentCents: (settle.data as any)?.paymentCents, cashAfterSettleCents: cashAfterSettle },
  navAfterSettleBucket: navAfterSettleBreakdown?.ecosystemCredits,
  doubleSettle: (await invokeTool(createSession(fixedRun), 'settle_ecosystem_credits', { recordId: fixedRecordId })).code,
  navAfterSettleAgain: computeNav(fixedRun.state).total,
};

// ---------------------------------------------------------------- 7 clawback and expiry
// clawback: cancel the verified record on the same day (yearsHeld = 0 < permanenceYears = 1)
session = createSession(fixedRun);
const cashBeforeClawback = session.run.state.finance.cashCents;
const cancel = await invokeTool(session, 'cancel_ecosystem_enrollment', { recordId: fixedRecordId });
out.permanenceClawback = {
  code: cancel.code,
  clawbackCents: (cancel.data as any)?.clawbackCents ?? (cancel.data as any)?.cancellation?.clawback?.clawbackCents ?? null,
  recordStatus: (cancel.data as any)?.record?.status ?? (cancel.data as any)?.cancellation?.record?.status ?? null,
  cashBefore: cashBeforeClawback,
  cashAfter: session.run.state.finance.cashCents,
  rawData: cancel.data,
};

// expiry/auto-settlement: verified, unsettled season record at year 1 day 1
const settledRecord = (fixedRun.state.ecosystemMarkets?.records ?? []).find((r: any) => r.id === fixedRecordId);
const unSettled = settledRecord
  ? { ...settledRecord, note: undefined, settledYearIndex: undefined, settledDay: undefined, status: 'verified' as const }
  : null;
if (unSettled !== null) {
  let expiryState: any = {
    ...run0.state,
    clock: { ...run0.state.clock, yearIndex: 1, day: 1, ticks: 1460 },
    extendedSystems: {
      ...run0.state.extendedSystems,
      operationsLog: [
        {
          id: 'PROBE-FILED-1',
          yearIndex: 0,
          day: 120,
          phase: 'afternoon',
          actor: 'owner',
          action: 'plant',
          targetId: field.id,
          workOrderId: completedOrder?.id,
          filedByAgent: true,
        },
      ],
    },
    ecosystemMarkets: { records: [unSettled] },
  };
  const cashBefore = expiryState.finance.cashCents;
  const expiryAfter = expireEcosystemRecordsForState(expiryState, expiryState.clock);
  out.expiryAutoSettlement = {
    recordBefore: { status: unSettled.status, endsYearIndex: unSettled.endsYearIndex, endsDay: unSettled.endsDay, quote: unSettled.settlementQuoteCents },
    recordAfter: expiryAfter.ecosystemMarkets?.records?.[0]
      ? {
          status: expiryAfter.ecosystemMarkets.records[0].status,
          note: expiryAfter.ecosystemMarkets.records[0].note,
          settledYearIndex: expiryAfter.ecosystemMarkets.records[0].settledYearIndex,
          settledDay: expiryAfter.ecosystemMarkets.records[0].settledDay,
        }
      : null,
    cashDeltaCents: expiryAfter.finance.cashCents - cashBefore,
    navAfter: ecosystemCreditsNavCents(expiryAfter, catalog.ecosystemMarkets?.programs ?? []),
  };
}

// Where does the clock end after the season? (day 365 night -> year 1 day 1)
out.seasonBoundary = {
  note: 'expiry triggers only once the clock reaches year 1; a record enrolled on day D ends at year 1 day D',
};

console.log(JSON.stringify(out, null, 2));
