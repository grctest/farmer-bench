/**
 * Seed-1 dispatcher probe for the ecosystem-credit sale loop after the report
 * 56 implementation pass. Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/56-ecosystem-credit-sale-farmer/probes/probe-ecosystem-credit-loop.seed1.v2.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import { createWorkOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav, forcedLiquidationBreakdown } from '../../../../src/farmbench/engine/scoring.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import { expireEcosystemRecordsForState } from '../../../../src/farmbench/engine/ecosystem-markets.ts';

const log = (label: string, data: unknown) =>
  console.log(`\n## ${label}\n${JSON.stringify(data, null, 2)}`);

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const st = () => session.run.state as any;
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
const patch = (fn: (s: any) => any) => {
  session.run = { ...session.run, state: fn(session.run.state) };
};

const field = st().fields[0];
const acres = 5;
const withPracticeEvidenceFor = (state: any, targetFieldId: string) => {
  const placed = createWorkOrder({
    id: 'WO-PROBE-COVER',
    operation: 'plant',
    fieldId: targetFieldId,
    acres,
    plan: planOperation(
      { acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
    effectData: {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
      targetPopulationPerAcre: 32000,
      seedPlateId: 'corn-plate-1',
      tenderCleanoutVerified: true,
    },
  });
  return {
    ...state,
    workOrders: [...state.workOrders, { ...placed, status: 'complete', progressPct: 100, operatorId: null }],
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: [
        ...(state.extendedSystems?.operationsLog ?? []),
        {
          id: 'LOG-PROBE-COVER',
          yearIndex: 0,
          day: 1,
          phase: 'morning',
          actor: 'agent',
          action: 'plant',
          targetId: targetFieldId,
          workOrderId: 'WO-PROBE-COVER',
          filedByAgent: true,
        },
      ],
    },
  };
};

patch((s) => withPracticeEvidenceFor(s, field.id));

const obs = await call('get_observation', {});
log('ORIENTATION', {
  catalogPrograms: ((obs.data as any)?.catalogues?.ecosystemPrograms ?? []).map((p: any) => ({
    id: p.id,
    contractYears: p.contractYears,
    seasonContractYears: p.seasonContractYears,
    seasonEnablingTool: p.seasonEnablingTool,
    requiredActions: p.requiredActions,
  })),
  ecosystemSliceBefore: (obs.data as any)?.sales?.ecosystem ?? null,
  ecosystemOpportunityPresent: ((obs.data as any).opportunities ?? []).some(
    (o: any) => o.id === 'sell_ecosystem_credits',
  ),
});

const enroll = await call('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover', fieldId: field.id, cropId: 'corn', practice: 'cover_crop', acres,
});
const r1 = (enroll.data as any)?.record?.id;
log('ENROLL_SEASON', {
  code: enroll.code,
  record: (enroll.data as any)?.record,
  feeCents: (enroll.data as any)?.feeCents,
});

const verifyNoEv = await call('verify_ecosystem_credits', {
  recordId: r1, fieldId: field.id, practice: 'cover_crop', loggedActions: [],
});
log('VERIFY_WITHOUT_EVIDENCE', {
  code: verifyNoEv.code,
  accepted: (verifyNoEv.data as any)?.accepted,
  reasons: (verifyNoEv.data as any)?.reasons,
  status: (verifyNoEv.data as any)?.record?.status,
});

const verifyRetry = await call('verify_ecosystem_credits', {
  recordId: r1, fieldId: field.id, practice: 'cover_crop', loggedActions: ['plant'],
});
log('VERIFY_RETRY_WITH_EVIDENCE', {
  code: verifyRetry.code,
  accepted: (verifyRetry.data as any)?.accepted,
  reasons: (verifyRetry.data as any)?.reasons,
  status: (verifyRetry.data as any)?.record?.status,
  creditsIssued: (verifyRetry.data as any)?.record?.creditsIssued,
  settlementQuoteCents: (verifyRetry.data as any)?.record?.settlementQuoteCents,
});

const markets = await call('get_ecosystem_markets', {});
log('GET_ECOSYSTEM_MARKETS', {
  record: (markets.data as any)?.records?.[0]
    ? {
        id: (markets.data as any).records[0].id,
        status: (markets.data as any).records[0].status,
        evidenceLogged: (markets.data as any).records[0].evidenceLogged,
        requiredActions: (markets.data as any).records[0].requiredActions,
        settlementQuoteCents: (markets.data as any).records[0].settlementQuoteCents,
        navCents: (markets.data as any).records[0].navCents,
      }
    : null,
});

const obsAfter = await call('get_observation', {});
const boundedSales = buildSalesObservationSlices(st());
log('OBSERVATION_AFTER_VERIFY', {
  slicePresent: boundedSales?.ecosystem !== undefined,
  slice: (obsAfter.data as any)?.sales?.ecosystem ?? null,
  opportunityPresent: ((obsAfter.data as any).opportunities ?? []).some(
    (o: any) => o.id === 'sell_ecosystem_credits',
  ),
});

const navBefore = computeNav(st());
const forcedBefore = forcedLiquidationBreakdown(st());
log('NAV_BEFORE_SETTLE', {
  holdingEcosystem: navBefore.ecosystemCredits,
  forcedEcosystem: forcedBefore.ecosystemCredits,
});

const cashBeforeSettle = st().finance.cashCents;
const settle = await call('settle_ecosystem_credits', { recordId: r1 });
log('SETTLE', {
  code: settle.code,
  paymentCents: (settle.data as any)?.paymentCents,
  cashDelta: st().finance.cashCents - cashBeforeSettle,
});
const settleAgain = await call('settle_ecosystem_credits', { recordId: r1 });
log('SETTLE_AGAIN', { code: settleAgain.code });
log('NAV_AFTER_SETTLE', {
  holdingEcosystem: computeNav(st()).ecosystemCredits,
});

const cashBeforeCancel = st().finance.cashCents;
const cancel = await call('cancel_ecosystem_enrollment', { recordId: r1 });
log('CANCEL_CLAWBACK', {
  code: cancel.code,
  clawbackCents: (cancel.data as any)?.clawbackCents,
  ecosystemRegistryStandingBefore: (cancel.data as any)?.ecosystemRegistryStandingBefore,
  ecosystemRegistryStandingAfter: (cancel.data as any)?.ecosystemRegistryStandingAfter,
  processorStanding: st().reputation?.counterparties?.processor?.score,
  cashDelta: st().finance.cashCents - cashBeforeCancel,
});

// Fresh run for the in-season auto-settlement path: the manual run above has
// already consumed the F-001 year-0 settlement once-key.
const run2 = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session2 = createSession(run2);
const st2 = () => session2.run.state as any;
const call2 = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session2, name, args);
const patch2 = (fn: (s: any) => any) => {
  session2.run = { ...session2.run, state: fn(session2.run.state) };
};
patch2((s) => withPracticeEvidenceFor(s, field.id));
const enroll2 = await call2('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover', fieldId: field.id, cropId: 'corn', practice: 'cover_crop', acres,
});
const r2 = (enroll2.data as any)?.record?.id;
const verify2 = await call2('verify_ecosystem_credits', {
  recordId: r2, fieldId: field.id, practice: 'cover_crop', loggedActions: ['plant'],
});
log('VERIFY_AUTO_TARGET', {
  code: verify2.code,
  accepted: (verify2.data as any)?.accepted,
  status: (verify2.data as any)?.record?.status,
  quote: (verify2.data as any)?.record?.settlementQuoteCents,
});
const cashBeforeAuto = st2().finance.cashCents;

// The compliance Night sweep calls expireEcosystemRecordsForState with the
// day-365 clock; invoke the same engine hook directly to keep this probe
// independent of unrelated night-system modules.
patch2((s) => {
  const clock = clockAtTick((365 - 1) * 4 + 3);
  const next = { ...s, clock };
  return expireEcosystemRecordsForState(next, clock);
});
log('AFTER_SEASON_LAST_DAY_NIGHT', {
  clock: st2().clock,
  record: (st2().ecosystemMarkets?.records ?? []).find((r: any) => r.id === r2) ?? null,
  cashDelta: st2().finance.cashCents - cashBeforeAuto,
  navEcosystem: computeNav(st2()).ecosystemCredits,
  settlementPostings: (st2().ledger.postings ?? []).filter((p: any) => /Auto-settle ecosystem/.test(p.memo ?? '')).length,
});

const beforeExtra = (st2().ledger.postings ?? []).filter((p: any) => /Auto-settle ecosystem/.test(p.memo ?? '')).length;
// The compliance Night sweep calls expireEcosystemRecordsForState with the
// day-365 clock; invoke the same engine hook directly to keep this probe
// independent of unrelated night-system modules.
patch2((s) => {
  const clock = clockAtTick((365 - 1) * 4 + 3);
  const next = { ...s, clock };
  return expireEcosystemRecordsForState(next, clock);
});
log('AFTER_EXTRA_NIGHT', {
  settlementPostingsBefore: beforeExtra,
  settlementPostingsAfter: (st2().ledger.postings ?? []).filter((p: any) => /Auto-settle ecosystem/.test(p.memo ?? '')).length,
});

patch2((s) => ({ ...s, clock: clockAtTick(0) }));
const priceAttempt = await call2('settle_ecosystem_credits', {
  recordId: r2, priceCents: 1_000_000, creditPriceCents: 1_000_000,
});
log('CALLER_PRICE_ATTEMPT', { code: priceAttempt.code, issues: (priceAttempt.data as any)?.issues });
