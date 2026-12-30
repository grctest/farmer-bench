/**
 * Seed-1 dispatcher probe for the ecosystem-credit sale loop.
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/56-ecosystem-credit-sale-farmer/probes/probe-ecosystem-credit-loop.seed1.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { planOperation } from '../../../../src/farmbench/engine/physics.ts';
import { createWorkOrder } from '../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav, forcedLiquidationBreakdown } from '../../../../src/farmbench/engine/scoring.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';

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
log('RUN_FIELDS', st().fields.map((f: any) => ({ id: f.id, acres: f.acres, cropId: f.cropId })));

const placed = createWorkOrder({
  id: 'WO-PROBE-COVER',
  operation: 'plant',
  fieldId: field.id,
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
patch((s) => ({
  ...s,
  workOrders: [...s.workOrders, { ...placed, status: 'complete', progressPct: 100, operatorId: null }],
  extendedSystems: {
    ...s.extendedSystems,
    operationsLog: [
      ...(s.extendedSystems?.operationsLog ?? []),
      {
        id: 'LOG-PROBE-COVER',
        yearIndex: 0,
        day: 1,
        phase: 'morning',
        actor: 'agent',
        action: 'plant',
        targetId: field.id,
        workOrderId: 'WO-PROBE-COVER',
        filedByAgent: true,
      },
    ],
  },
}));

// ---------- 1. Orientation ----------
const obs = await call('get_observation', {});
const obsData = obs.data as any;
log('ORIENTATION', {
  ecosystemSliceBefore: obsData.sales?.ecosystem ?? null,
  catalogPrograms: obsData.catalogues?.ecosystemPrograms?.map((p: any) => ({
    id: p.id, contractYears: p.contractYears, creditPriceCents: p.creditPriceCents,
    practice: p.practice, enablingTool: p.enablingTool,
  })),
  ecosystemOpportunityPresent: (obsData.opportunities ?? []).some((o: any) => o.id === 'sell_ecosystem_credits'),
  navBasis: obsData.navBasis ?? null,
  salesKeys: obsData.sales ? Object.keys(obsData.sales) : null,
});

// ---------- 2. Enroll on the one-season contract ----------
const cashBeforeEnroll = st().finance.cashCents;
const enroll = await call('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover', fieldId: field.id, cropId: 'corn', practice: 'cover_crop', acres,
});
log('ENROLL_SEASON', {
  code: enroll.code,
  record: (enroll.data as any)?.record,
  feeCents: (enroll.data as any)?.feeCents,
  cashDelta: st().finance.cashCents - cashBeforeEnroll,
});
const r1 = (enroll.data as any)?.record?.id;

// ---------- 3. Evidence gate: verify without evidence ----------
const verifyNoEv = await call('verify_ecosystem_credits', {
  recordId: r1, fieldId: field.id, practice: 'cover_crop', loggedActions: [],
});
log('VERIFY_WITHOUT_EVIDENCE', {
  code: verifyNoEv.code,
  accepted: (verifyNoEv.data as any)?.accepted,
  reasons: (verifyNoEv.data as any)?.reasons,
  status: (verifyNoEv.data as any)?.record?.status,
  creditsIssued: (verifyNoEv.data as any)?.record?.creditsIssued,
});

// Retry the rejected record now that the work order exists.
const verifyRetry = await call('verify_ecosystem_credits', {
  recordId: r1, fieldId: field.id, practice: 'cover_crop', loggedActions: ['plant'],
});
log('VERIFY_REJECTED_RETRY', {
  code: verifyRetry.code,
  accepted: (verifyRetry.data as any)?.accepted,
  reasons: (verifyRetry.data as any)?.reasons,
  status: (verifyRetry.data as any)?.record?.status,
});

// ---------- 4. Enroll again and verify with evidence ----------
const enroll2 = await call('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover', fieldId: field.id, cropId: 'corn', practice: 'cover_crop', acres,
});
const r2 = (enroll2.data as any)?.record?.id;
const verify2 = await call('verify_ecosystem_credits', {
  recordId: r2, fieldId: field.id, practice: 'cover_crop', loggedActions: ['plant'],
});
log('VERIFY_WITH_EVIDENCE', {
  code: verify2.code,
  accepted: (verify2.data as any)?.accepted,
  reasons: (verify2.data as any)?.reasons,
  record: (verify2.data as any)?.record,
});

const ecoBefore = await call('get_ecosystem_markets', {});
log('ECOSYSTEM_MARKETS_BEFORE_SETTLE', ecoBefore.data);
const navBefore = computeNav(st());
const forcedBefore = forcedLiquidationBreakdown(st());
log('NAV_BREAKDOWN_BEFORE_SETTLE', {
  holdingEcosystem: navBefore.ecosystemCredits,
  forcedEcosystem: forcedBefore.ecosystemCredits,
});

const obsAfter = await call('get_observation', {});
const boundedSales = buildSalesObservationSlices(st());
const unboundedSales = buildSalesObservationSlices(st(), false);
log('ORIENTATION_AFTER_VERIFY', {
  boundedSalesKeys: boundedSales ? Object.keys(boundedSales) : null,
  boundedEcosystem: (boundedSales as any)?.ecosystem ?? null,
  unboundedEcosystem: (unboundedSales as any)?.ecosystem ?? null,
  opportunityPresent: ((obsAfter.data as any).opportunities ?? []).some((o: any) => o.id === 'sell_ecosystem_credits'),
});

// ---------- 5. Manual settlement ----------
const cashBeforeSettle = st().finance.cashCents;
const settle = await call('settle_ecosystem_credits', { recordId: r2 });
log('SETTLE', { code: settle.code, data: settle.data, cashDelta: st().finance.cashCents - cashBeforeSettle });
const settleAgain = await call('settle_ecosystem_credits', { recordId: r2 });
log('SETTLE_AGAIN', { code: settleAgain.code, data: settleAgain.data });

const navAfter = computeNav(st());
const forcedAfter = forcedLiquidationBreakdown(st());
log('NAV_BREAKDOWN_AFTER_SETTLE', {
  holdingEcosystem: navAfter.ecosystemCredits,
  forcedEcosystem: forcedAfter.ecosystemCredits,
});

// ---------- 6. Clawback on the settled record ----------
const cashBeforeCancel = st().finance.cashCents;
const standingBefore = st().reputation;
const cancel = await call('cancel_ecosystem_enrollment', { recordId: r2 });
log('CANCEL_CLAWBACK', {
  code: cancel.code,
  data: cancel.data,
  cashDelta: st().finance.cashCents - cashBeforeCancel,
  reputationBefore: standingBefore,
  reputationAfter: st().reputation,
});

// ---------- 7. Enroll a fresh record and test expiry / auto-settlement ----------
const enroll3 = await call('enroll_ecosystem_market_season', {
  programId: 'eco-carbon-cover', fieldId: field.id, cropId: 'corn', practice: 'cover_crop', acres,
});
const r3 = (enroll3.data as any)?.record?.id;
const verify3 = await call('verify_ecosystem_credits', {
  recordId: r3, fieldId: field.id, practice: 'cover_crop', loggedActions: ['plant'],
});
log('VERIFY_AUTO_TARGET', {
  code: verify3.code,
  record: (verify3.data as any)?.record,
  recordId: r3,
});
const ecoLedgerCount = () => (st().ledger.postings ?? []).filter((p: any) => /ecosystem/i.test(p.memo ?? '')).map((p: any) => ({ memo: p.memo, entries: p.entries, onceKey: p.onceKey }));
log('ECOSYSTEM_LEDGER_POSTINGS_BEFORE_AUTO', ecoLedgerCount());
const cashBeforeAuto = st().finance.cashCents;

// Advance to year 0 day 365 night (last tick of the season) and run the real night systems.
patch((s) => ({ ...s, clock: clockAtTick(1460 - 1) }));
session.run = endPhase(session.run, session.systems, session.expectedSystems, { validate: false });
log('AFTER_SEASON_LAST_TICK', {
  clock: st().clock,
  record3: (st().ecosystemMarkets?.records ?? []).find((r: any) => r.id === r3) ?? null,
  cashDelta: st().finance.cashCents - cashBeforeAuto,
  navEcosystem: computeNav(st()).ecosystemCredits,
});

// Advance past the year boundary into year 1 day 1 night (outside a 365-day horizon).
patch((s) => ({ ...s, clock: clockAtTick(1464 + 3) }));
session.run = endPhase(session.run, session.systems, session.expectedSystems, { validate: false });
log('AFTER_YEAR1_DAY1_TICK', {
  clock: st().clock,
  record3: (st().ecosystemMarkets?.records ?? []).find((r: any) => r.id === r3) ?? null,
  cashDelta: st().finance.cashCents - cashBeforeAuto,
  navEcosystem: computeNav(st()).ecosystemCredits,
  ecosystemPostings: ecoLedgerCount(),
});
// one more night tick: prove the settled/expired record is not paid twice
const beforeExtra = ecoLedgerCount().length;
patch((s) => ({ ...s, clock: clockAtTick(1468 + 3) }));
session.run = endPhase(session.run, session.systems, session.expectedSystems, { validate: false });
log('AFTER_EXTRA_NIGHT', {
  clock: st().clock,
  record3: (st().ecosystemMarkets?.records ?? []).find((r: any) => r.id === r3) ?? null,
  ecosystemPostingsBefore: beforeExtra,
  ecosystemPostingsAfter: ecoLedgerCount().length,
});

// ---------- 8. Caller-supplied price rejection ----------
const priceAttempt = await call('settle_ecosystem_credits', {
  recordId: r3, priceCents: 1_000_000, creditPriceCents: 1_000_000,
});
log('CALLER_PRICE_ATTEMPT', { code: priceAttempt.code, data: priceAttempt.data });
