/**
 * Fixed-seed (seed 1) probe for credit timing, information dating, the MRTN
 * decision readout, and night settlement.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-03-credit-decision.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, any> = { seed };

async function advanceOneDay(s: any): Promise<void> {
  const day = s.run.state.clock.day;
  const year = s.run.state.clock.yearIndex;
  let guard = 0;
  while (
    s.run.state.clock.day === day &&
    s.run.state.clock.yearIndex === year &&
    guard++ < 20
  ) {
    if (s.reflectionPhase) await invokeTool(s, 'end_day');
    else await invokeTool(s, 'end_phase');
  }
  if (s.reflectionPhase) await invokeTool(s, 'end_day');
}

const run = await createRun({ seed });
const s = createSession(run);
const fieldId = s.run.state.fields[0].id;

const bandBefore: any = await invokeTool(s, 'get_corn_mrtn_n_rate_band', {
  previousCropId: 'corn',
  fieldId,
});
const soilBefore = s.run.state.fields[0].soil.nitrateNitrogenKgHa;
const cashBefore = s.run.state.finance.cashCents;

const test: any = await invokeTool(s, 'soil_test', { fieldId });

const reportPending: any = await invokeTool(s, 'get_soil_report');
const pendingTest = reportPending.data[0].tests?.[0];
const bandPending: any = await invokeTool(s, 'get_corn_mrtn_n_rate_band', {
  previousCropId: 'corn',
  fieldId,
});

out.preAvailability = {
  bandBefore: {
    minimumRateLbNPerAcre: bandBefore.data?.minimumRateLbNPerAcre,
    maximumRateLbNPerAcre: bandBefore.data?.maximumRateLbNPerAcre,
    adjustmentsApplied: bandBefore.data?.adjustmentsApplied,
    nitrateCredit: bandBefore.data?.nitrateCredit,
  },
  soilNitrateBefore: soilBefore,
  cashBefore,
  sampledAt: test.data?.availableAt ? s.run.state.fields[0].soilTests[0].sampledAt : null,
  pendingStatus: pendingTest?.status,
  pendingHasComposites: pendingTest?.composites !== undefined,
  pendingHasNitrateCredit: pendingTest?.nitrateCredit !== undefined,
  pendingAgeDays: pendingTest?.ageDays,
  bandPending: {
    minimumRateLbNPerAcre: bandPending.data?.minimumRateLbNPerAcre,
    maximumRateLbNPerAcre: bandPending.data?.maximumRateLbNPerAcre,
    adjustmentsApplied: bandPending.data?.adjustmentsApplied,
    nitrateCredit: bandPending.data?.nitrateCredit,
  },
};

// Advance until the result is available (morning of availableAt)
while (s.run.state.clock.day < test.data.availableAt.day) {
  await advanceOneDay(s);
}

const reportAvailable: any = await invokeTool(s, 'get_soil_report');
const availableTest = reportAvailable.data[0].tests?.[0];
const bandAfter: any = await invokeTool(s, 'get_corn_mrtn_n_rate_band', {
  previousCropId: 'corn',
  fieldId,
});

out.availabilityDay = {
  clock: { ...s.run.state.clock },
  status: availableTest?.status,
  ageDays: availableTest?.ageDays,
  sampledAt: availableTest?.sampledAt,
  availableAt: availableTest?.availableAt,
  nitrateCredit: availableTest?.nitrateCredit,
  soilNitrate: s.run.state.fields[0].soil.nitrateNitrogenKgHa,
  settlement:
    s.run.state.fields[0].soilTests?.[0]?.nitrateCreditSettlement ?? null,
  bandAfter: {
    minimumRateLbNPerAcre: bandAfter.data?.minimumRateLbNPerAcre,
    maximumRateLbNPerAcre: bandAfter.data?.maximumRateLbNPerAcre,
    baseMinimumRateLbNPerAcre: bandAfter.data?.baseMinimumRateLbNPerAcre,
    baseMaximumRateLbNPerAcre: bandAfter.data?.baseMaximumRateLbNPerAcre,
    adjustmentsApplied: bandAfter.data?.adjustmentsApplied,
    creditKinds: bandAfter.data?.creditKinds,
    nitrateCredit: bandAfter.data?.nitrateCredit,
  },
};

// A further night must not re-settle the once-per-record credit.
await advanceOneDay(s);
out.idempotence = {
  clock: { ...s.run.state.clock },
  settlement:
    s.run.state.fields[0].soilTests?.[0]?.nitrateCreditSettlement ?? null,
  soilNitrate: s.run.state.fields[0].soil.nitrateNitrogenKgHa,
  pendingTestCount: s.run.state.fields[0].soilTests?.length,
};

// Capture the full settlement posting (professional_fees debit) from the ledger.
const postings = s.run.state.ledger?.postings ?? [];
out.ledger = postings
  .filter((p: any) =>
    (p.memo ?? '').toLowerCase().includes('soil'),
  )
  .slice(-2)
  .map((p: any) => ({
    id: p.id,
    memo: p.memo,
    day: p.day,
    entries: p.entries,
  }));

console.log(JSON.stringify(out, null, 2));
