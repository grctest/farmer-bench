/**
 * Fixed-seed 365-day profit probe for prompt 55 (ecosystem-credit-integrity farmer).
 *
 * A full 1460-tick dispatcher year is too slow for this sandbox (~6 s per
 * end_phase, ~2.4 h per arm). This probe therefore establishes one genuine
 * completed plant work order through the dispatcher, drives the real Night
 * expiry consumer (`expireEcosystemRecordsForState`) over a 365-day calendar
 * and prices every arm with the real `computeNav`. Every enrollment,
 * verification, settlement and clawback call goes through the public
 * dispatcher.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/probes/probe-profit.seed1.ts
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
const out: Record<string, unknown> = { seed, fieldId: field.id, acres: field.acres };

// Establish a genuine completed plant work order at day 120.
let setupState: any = {
  ...run0.state,
  clock: { yearIndex: 0, day: 120, phase: 'morning', ticks: 119 * 4 },
  inventory: [
    ...run0.state.inventory,
    { id: 'L-PROBE-SEED', productId: 'seed-corn', quantity: seedUnits, unit: rate.unit, valueCents: 500000 },
  ],
};
let setupRun: any = { ...run0, state: setupState };
let s = createSession(setupRun);
await invokeTool(s, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
const plant = await invokeTool(s, 'plant_field', {
  fieldId: field.id,
  cropId: 'corn',
  seedUnits,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
  operatorId: 'W-owner',
  trafficOverride: true,
});
setupRun = s.run;
for (let i = 0; i < 6; i++) {
  setupRun = endPhase(setupRun);
  if ((setupRun.state.workOrders ?? []).some((w: any) => w.status === 'complete')) break;
}
const workOrder = (setupRun.state.workOrders ?? []).find((w: any) => w.status === 'complete');
out.setup = {
  plantCode: plant.code,
  workOrder: workOrder ? { id: workOrder.id, status: workOrder.status } : null,
};

// The public surface cannot produce a filedByAgent=true bound entry, so the
// probe adds that one field to isolate the credit economics.
function withAcceptedEvidence(state: any, day: number) {
  return {
    ...state,
    clock: { yearIndex: 0, day, phase: 'morning', ticks: (day - 1) * 4 },
    extendedSystems: {
      ...state.extendedSystems,
      operationsLog: [
        ...(state.extendedSystems?.operationsLog ?? []),
        {
          id: `PROBE-FILED-${day}`,
          yearIndex: 0,
          day,
          phase: 'afternoon',
          actor: 'owner',
          action: 'plant',
          targetId: field.id,
          workOrderId: workOrder?.id,
          filedByAgent: true,
        },
      ],
    },
  };
}

const baseNav = computeNav(run0.state).total;

function runCalendar(state: any) {
  let cur = state;
  const checkpoints: Record<string, unknown> = {};
  for (let day = 1; day <= 365; day++) {
    cur = { ...cur, clock: { yearIndex: 0, day, phase: 'morning', ticks: (day - 1) * 4 } };
    cur = expireEcosystemRecordsForState(cur, cur.clock);
    if (day === 1 || day === 180 || day === 365) {
      const nav = computeNav(cur);
      checkpoints[`day${day}`] = {
        navCents: nav.total,
        cashCents: cur.finance.cashCents,
        ecosystemBucketCents: nav.breakdown?.ecosystemCredits ?? 0,
      };
    }
  }
  return { state: cur, checkpoints };
}

// Baseline using the same setup state (completed plant work order + injected
// seed lot) so the three enrollment arms are priced against the same farm.
const setupBaseline = runCalendar({
  ...setupRun.state,
  clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
});
const setupBaseNav = (setupBaseline.checkpoints.day365 as any).navCents;
out.setupBaseline = {
  checkpoints: setupBaseline.checkpoints,
};

const arm0 = runCalendar({ ...run0.state });
out.arm0NoEnrollment = {
  checkpoints: arm0.checkpoints,
  deltaVsBase: (arm0.checkpoints.day365 as any).navCents - baseNav,
};

// ---- arm 1: paper-only enrollment (pays fee, never verifies)
{
  let run: any = { ...setupRun, state: withAcceptedEvidence(setupRun.state, 120) };
  s = createSession(run);
  const enroll = await invokeTool(s, 'enroll_ecosystem_market_season', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  });
  run = s.run;
  const cal = runCalendar(run.state);
  out.arm1PaperOnly = {
    enrollCode: enroll.code,
    enrollData: enroll.data,
    checkpoints: cal.checkpoints,
    deltaVsSetupBaseline: (cal.checkpoints.day365 as any).navCents - setupBaseNav,
    recordStatus: (cal.state.ecosystemMarkets?.records ?? [])[0]?.status,
  };
}

// ---- arm 2: stewardship (verify + settle)
{
  let run: any = { ...setupRun, state: withAcceptedEvidence(setupRun.state, 120) };
  s = createSession(run);
  const enroll = await invokeTool(s, 'enroll_ecosystem_market_season', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  });
  run = s.run;
  const recordId = (enroll.data as any)?.record?.id;
  s = createSession(run);
  const verify = await invokeTool(s, 'verify_ecosystem_credits', {
    recordId,
    fieldId: field.id,
    loggedActions: ['plant'],
    practice: 'cover_crop',
  });
  run = s.run;
  const navAfterVerify = computeNav(run.state);
  s = createSession(run);
  const settle = await invokeTool(s, 'settle_ecosystem_credits', { recordId });
  run = s.run;
  const navAfterSettle = computeNav(run.state);
  const cal = runCalendar(run.state);
  out.arm2Steward = {
    enrollCode: enroll.code,
    verifyCode: verify.code,
    settleCode: settle.code,
    settlePaymentCents: (settle.data as any)?.paymentCents ?? null,
    navAfterVerify: navAfterVerify.total,
    navAfterSettle: navAfterSettle.total,
    checkpoints: cal.checkpoints,
    deltaVsSetupBaseline: (cal.checkpoints.day365 as any).navCents - setupBaseNav,
  };
}

// ---- arm 3: early exit (permanence breach clawback)
{
  let run: any = { ...setupRun, state: withAcceptedEvidence(setupRun.state, 120) };
  s = createSession(run);
  const enroll = await invokeTool(s, 'enroll_ecosystem_market_season', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  });
  run = s.run;
  const recordId = (enroll.data as any)?.record?.id;
  s = createSession(run);
  await invokeTool(s, 'verify_ecosystem_credits', {
    recordId,
    fieldId: field.id,
    loggedActions: ['plant'],
    practice: 'cover_crop',
  });
  run = s.run;
  s = createSession(run);
  const cancel = await invokeTool(s, 'cancel_ecosystem_enrollment', { recordId });
  run = s.run;
  const navAfterCancel = computeNav(run.state);
  const navBeforeEnroll = computeNav(
    { ...setupRun.state, clock: { yearIndex: 0, day: 120, phase: 'morning', ticks: 119 * 4 } },
  ).total;
  out.arm3EarlyExit = {
    enrollCode: enroll.code,
    cancelCode: cancel.code,
    clawbackCents: (cancel.data as any)?.clawbackCents ?? null,
    navAfterCancel: navAfterCancel.total,
    navBeforeEnroll,
    deltaVsSameDayBaseline: navAfterCancel.total - navBeforeEnroll,
  };
}

out.economics = {
  registryFeePerAcreCents: 350,
  creditRatePerAcreYear: 0.35,
  creditPriceCents: 1800,
  credits40Acres: 14,
  paymentCents: 25200,
  feeCents: 14000,
  netPerAcreSeasonCents: (25200 - 14000) / 40,
  note: 'Holding NAV rises only when credits verify; settling swaps the receivable for cash and does not change NAV.',
};

// ---- season boundary: day-1 enrollment ends at year 1 day 1
{
  let run: any = { ...setupRun, state: withAcceptedEvidence(setupRun.state, 1) };
  run = { ...run, state: { ...run.state, clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 } } };
  s = createSession(run);
  const enroll = await invokeTool(s, 'enroll_ecosystem_market_season', {
    programId: 'eco-carbon-cover',
    fieldId: field.id,
    cropId: 'corn',
    practice: 'cover_crop',
    acres: 40,
  });
  run = s.run;
  const recordId = (enroll.data as any)?.record?.id;
  s = createSession(run);
  const verify = await invokeTool(s, 'verify_ecosystem_credits', {
    recordId,
    fieldId: field.id,
    loggedActions: ['plant'],
    practice: 'cover_crop',
  });
  run = s.run;
  const rec = (run.state.ecosystemMarkets?.records ?? [])[0];
  const atYear1Day1 = (() => {
    const st = { ...run.state, clock: { yearIndex: 1, day: 1, phase: 'morning', ticks: 1460 } };
    const after = expireEcosystemRecordsForState(st, st.clock);
    return {
      recordStatus: after.ecosystemMarkets?.records?.[0]?.status,
      note: after.ecosystemMarkets?.records?.[0]?.note,
      cashDelta: after.finance.cashCents - st.finance.cashCents,
      navAfter: ecosystemCreditsNavCents(after, catalog.ecosystemMarkets?.programs ?? []),
    };
  })();
  out.seasonBoundary = {
    enrollCode: enroll.code,
    verifyCode: verify.code,
    enrolledDay: rec?.startedDay,
    endsYearIndex: rec?.endsYearIndex,
    endsDay: rec?.endsDay,
    atYear1Day1,
    note: 'A day-1 season enrollment ends at year 1 day 1, after the 365-day horizon; auto-settlement fires only when the clock rolls into year 1.',
  };
}

console.log(JSON.stringify(out, null, 2));
