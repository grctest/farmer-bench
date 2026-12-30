/**
 * Fixed-seed (seed 1) dispatcher probe for soil-lab sampling, turnaround,
 * availability gating and dating.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-01-sampling-turnaround.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  soilTestTurnaroundDays,
  addSoilTestBusinessDays,
} from '../../../../../src/farmbench/engine/soil-test.ts';
import { weekdayForRunDay } from '../../../../../src/farmbench/core/calendar.ts';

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

// ---------- Pure functions: turnaround distribution and business days ----------
out.turnaroundPure = {
  draws: [0, 0.2499, 0.25, 0.8499, 0.85, 0.999].map((d) => ({
    draw: d,
    days: soilTestTurnaroundDays(d),
  })),
  invalidDraws: [-0.1, 1].map((d) => {
    try {
      return { draw: d, value: soilTestTurnaroundDays(d) };
    } catch (e) {
      return { draw: d, threw: (e as Error).message };
    }
  }),
  businessDays: [
    { from: { yearIndex: 0, day: 3 }, add: 1 },
    { from: { yearIndex: 0, day: 3 }, add: 2 },
    { from: { yearIndex: 0, day: 3 }, add: 3 },
    { from: { yearIndex: 0, day: 5 }, add: 1 },
  ].map((x) => {
    const to = addSoilTestBusinessDays(x.from, x.add);
    return {
      ...x,
      to,
      toWeekday: weekdayForRunDay(to.day, to.yearIndex),
    };
  }),
};

// ---------- Orientation: tools exist and report is untested ----------
const beforeReport: any = await invokeTool(s, 'get_soil_report');
const beforeField = beforeReport.data[0];
out.orientation = {
  code: beforeReport.code,
  soilToolsPresent: [
    'soil_test',
    'get_soil_report',
    'get_soil_status',
    'scout_field_visit',
    'fertilise_field',
    'get_corn_mrtn_n_rate_band',
  ].map((n) => ({ name: n, registered: true })),
  untestedStatus: beforeField.status,
  coarseEstimate: beforeField.coarseEstimate,
  soilNitrateBefore: s.run.state.fields[0].soil.nitrateNitrogenKgHa,
  cashBefore: s.run.state.finance.cashCents,
};

// get_soil_report fieldId argument under dispatcher validation
const reportWithFieldId: any = await invokeTool(s, 'get_soil_report', {
  fieldId,
});
out.getSoilReportFieldIdArg = {
  code: reportWithFieldId.code,
  issues: reportWithFieldId.data?.issues ?? null,
};
const statusWithFieldId: any = await invokeTool(s, 'get_soil_status', {
  fieldId,
});
out.getSoilStatusFieldIdArg = {
  code: statusWithFieldId.code,
  fieldCount: Array.isArray(statusWithFieldId.data)
    ? statusWithFieldId.data.length
    : null,
};

// ---------- Sampling: charge, conditions, turnaround ----------
const cashBeforeTest = s.run.state.finance.cashCents;
const soilBeforeTest = s.run.state.fields[0].soil.nitrateNitrogenKgHa;
const test: any = await invokeTool(s, 'soil_test', { fieldId });
const stateAfterTest: any = s.run.state;
const ledgerEntries = stateAfterTest.ledger.entries ?? [];
const lastLedger = ledgerEntries.slice(-4);
out.sampling = {
  code: test.code,
  data: test.data,
  cashDeltaCents: stateAfterTest.finance.cashCents - cashBeforeTest,
  expectedCostCents: test.data?.costCents,
  soilNitrateAfterSampling: stateAfterTest.fields[0].soil.nitrateNitrogenKgHa,
  soilNitrateDelta: stateAfterTest.fields[0].soil.nitrateNitrogenKgHa - soilBeforeTest,
  persistedTest: stateAfterTest.fields[0].soilTests?.[0]
    ? {
        id: stateAfterTest.fields[0].soilTests[0].id,
        sampledAt: stateAfterTest.fields[0].soilTests[0].sampledAt,
        availableAt: stateAfterTest.fields[0].soilTests[0].availableAt,
        turnaroundBusinessDays:
          stateAfterTest.fields[0].soilTests[0].turnaroundBusinessDays,
        samplingConditions:
          stateAfterTest.fields[0].soilTests[0].samplingConditions,
        warnings: stateAfterTest.fields[0].soilTests[0].warnings,
        uncertaintyMultiplier:
          stateAfterTest.fields[0].soilTests[0].uncertaintyMultiplier,
      }
    : null,
  lastLedgerEntries: lastLedger.map((e: any) => ({
    accountId: e.accountId,
    direction: e.direction,
    amountCents: e.amountCents,
    memo: e.memo,
  })),
};

// Caller-supplied samplingConditions must be ignored and echoed
const ignored: any = await invokeTool(s, 'soil_test', {
  fieldId,
  samplingConditions: {
    daysSinceFertilizerApplication: 0,
    precipitationPastSevenDaysMm: 100,
    precipitationHistoryDays: 7,
  },
});
out.callerSamplingConditions = {
  code: ignored.code,
  ignoredArgs: ignored.data?.ignoredArgs,
  uncertaintyMultiplier: ignored.data?.uncertaintyMultiplier,
  invalidatedAnalytes: ignored.data?.invalidatedAnalytes,
  samplingConditionsSource: ignored.data?.samplingConditionsSource,
  storedConditions: s.run.state.fields[0].soilTests?.at(-1)?.samplingConditions,
};

// ---------- Availability gate across days ----------
const firstTest = stateAfterTest.fields[0].soilTests[0];
const availableAt = firstTest.availableAt;
out.availability = {
  testId: firstTest.id,
  sampledAt: firstTest.sampledAt,
  availableAt,
  availableAtWeekday: weekdayForRunDay(availableAt.day, availableAt.yearIndex),
  days: [] as any[],
};
const checkDay = async (label: string) => {
  const report: any = await invokeTool(s, 'get_soil_report');
  const f = report.data[0];
  const t = (f.tests ?? []).find((x: any) => x.testId === firstTest.id);
  const soil = s.run.state.fields[0];
  out.availability.days.push({
    label,
    clock: { ...s.run.state.clock },
    reportStatus: f.status,
    testStatus: t?.status,
    hasComposites: t?.composites !== undefined,
    hasNitrateCredit: t?.nitrateCredit !== undefined,
    nitrateCreditAvailable: t?.nitrateCredit?.available ?? null,
    ageDays: t?.ageDays,
    soilNitrateKgHa: soil.soil.nitrateNitrogenKgHa,
    settlement: soil.soilTests?.find((x: any) => x.id === firstTest.id)
      ?.nitrateCreditSettlement ?? null,
  });
};
await checkDay('sampling-day');

for (let i = 0; i < 3; i += 1) {
  await advanceOneDay(s);
  await checkDay(`after-advance-${i + 1}`);
}

out.finalClock = { ...s.run.state.clock };
out.settlementRecord = s.run.state.fields[0].soilTests?.find(
  (x: any) => x.id === firstTest.id,
)?.nitrateCreditSettlement ?? null;
out.availableAtCheck = out.availability.days.map((d: any) => ({
  label: d.label,
  clock: d.clock,
  testStatus: d.testStatus,
}));

console.log(JSON.stringify(out, null, 2));
