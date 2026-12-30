/**
 * Fixed-seed (1) probe for the report schedule, bounded steps, the live
 * nightly finance caller, and the default session/session-off states.
 * Run: bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-report-calendar-365.ts
 * No test suite, no provider: engine helpers + finance system only.
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../../src/farmbench/engine/finance-system.ts';
import {
  advanceMarketRhythmNight,
  enableMarketRhythm,
  MARKET_REPORTS,
  reportStepBps,
} from '../../../../src/farmbench/engine/market-rhythm.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function nightClock(day: number, yearIndex = 0) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + 3);
}

const reportRows = MARKET_REPORTS.map((report) => ({
  id: report.id,
  day: report.day,
  bandBps: report.bandBps,
  crops: report.crops,
  seed1StepBps: reportStepBps(SEED, report.id, report.day, report.bandBps),
  withinBand:
    Math.abs(reportStepBps(SEED, report.id, report.day, report.bandBps)) <=
    report.bandBps,
}));

// A raw run (no session) has no rhythm seam: this is the documented optional
// seam that createSession stamps.
const rawRun = await createRun({ seed: SEED });
const rawRhythm = rawRun.state.extendedSystems?.marketRhythm;

// Nightly loop through the live caller (finance system) for a full 365-day year.
const finance = createFinanceSystem();
let yearlyState = enableMarketRhythm(rawRun.state);
const appliedEvents: Array<{
  day: number;
  reportId: string;
  bps: number;
  cropChecks: Array<{
    crop: string;
    before: number;
    after: number;
    expectedAfter: number;
    matchesSeededStep: boolean;
  }>;
  cornChanged: boolean;
}> = [];
const priorApplied: string[] = [];
for (let day = 1; day <= 365; day += 1) {
  const before = yearlyState;
  yearlyState = finance.run(yearlyState, {
    completedClock: nightClock(day),
    seed: SEED,
  });
  const appliedNow =
    yearlyState.extendedSystems?.marketRhythm?.appliedReports ?? [];
  const added = appliedNow.filter((id) => !priorApplied.includes(id));
  priorApplied.push(...added);
  for (const marker of added) {
    const [reportId, yearIndex] = marker.split('@');
    const report = MARKET_REPORTS.find((row) => row.id === reportId);
    if (report === undefined) continue;
    const bps = reportStepBps(SEED, report.id, report.day, report.bandBps);
    const cropChecks = report.crops.map((crop) => {
      const cropBefore = before.market?.pricesCents[crop] ?? 0;
      const cropAfter = yearlyState.market?.pricesCents[crop] ?? 0;
      const expectedAfter = Math.max(
        1,
        Math.round(cropBefore * (1 + bps / 10_000)),
      );
      return {
        crop,
        before: cropBefore,
        after: cropAfter,
        expectedAfter,
        matchesSeededStep: cropAfter === expectedAfter,
      };
    });
    appliedEvents.push({
      day,
      reportId: report.id,
      bps,
      cropChecks,
      cornChanged:
        (before.market?.pricesCents.corn ?? 0) !==
        (yearlyState.market?.pricesCents.corn ?? 0),
    });
    if (yearIndex !== '0') throw new Error(`unexpected year index ${yearIndex}`);
  }
}

// Same 365 nights with rhythm explicitly absent: the seam is opt-in.
let noRhythmState = rawRun.state;
for (let day = 1; day <= 365; day += 1) {
  noRhythmState = finance.run(noRhythmState, {
    completedClock: nightClock(day),
    seed: SEED,
  });
}
const noRhythmApplied =
  noRhythmState.extendedSystems?.marketRhythm?.appliedReports ?? [];

// A default session must stamp the seam (the named suspect seam).
const defaultSession = createSession(await createRun({ seed: SEED }));
const defaultSessionSeam = defaultSession.run.state.extendedSystems?.marketRhythm;
const defaultSessionCalendar = await invokeTool(
  defaultSession,
  'manage_markets',
  { action: 'calendar' },
);

// Upcoming-report alerts create an observation, and the observation surfaces
// the calendar clock.
const nearReport = createSession(
  await (async () => {
    const run = await createRun({ seed: SEED });
    return {
      ...run,
      state: {
        ...enableMarketRhythm(run.state),
        clock: clockAtTick((85 - 1) * 4),
      },
    };
  })(),
);
const nearObservation = buildObservation(nearReport.run.state);

// Seed 1 is all-bearish; show one favorable seed (4) for the directional path.
const seed4Steps = MARKET_REPORTS.map((report) => ({
  id: report.id,
  bps: reportStepBps('4', report.id, report.day, report.bandBps),
}));

// Direct helper idempotency on a report night.
const idempotentState = enableMarketRhythm(
  (() => {
    const run = rawRun;
    return { ...run.state, clock: nightClock(90) };
  })(),
);
const once = advanceMarketRhythmNight(idempotentState, nightClock(90), SEED);
const twice = advanceMarketRhythmNight(once, nightClock(90), SEED);

console.log(
  JSON.stringify(
    {
      seed: SEED,
      reports: reportRows,
      rawRunRhythmSeam: rawRhythm ?? null,
      defaultSession: {
        enabledBy: defaultSession.marketRhythmEnabledBy,
        seam: defaultSessionSeam ?? null,
        calendarCode: defaultSessionCalendar.code,
        calendar: defaultSessionCalendar.data,
      },
      observationAtDay85: {
        day: nearObservation.day,
        phase: nearObservation.phase,
        rhythmAlerts: nearObservation.alerts
          .filter((alert) => alert.id.startsWith('marketrhythm:'))
          .map((alert) => alert.id),
      },
      financeNight365: {
        appliedReports: priorApplied,
        appliedReportBps:
          yearlyState.extendedSystems?.marketRhythm?.appliedReportBps ?? {},
        events: appliedEvents,
        noticeIds: yearlyState.notices
          .filter((notice) => notice.id.startsWith('NOTICE-MARKET-REPORT-'))
          .map((notice) => notice.id),
      },
      noRhythmNight365: { appliedReports: noRhythmApplied },
      seed4FavorableSteps: seed4Steps,
      helperIdempotency: {
        onceApplied: once.extendedSystems?.marketRhythm?.appliedReports,
        twiceSamePrices:
          JSON.stringify(once.market?.pricesCents) ===
          JSON.stringify(twice.market?.pricesCents),
      },
    },
    null,
    2,
  ),
);
