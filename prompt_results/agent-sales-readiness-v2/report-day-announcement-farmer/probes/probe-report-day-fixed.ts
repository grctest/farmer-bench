/**
 * Post-implementation fixed-seed (1) probe for the report-day-announcement
 * farmer. Confirms: harvest-aligned schedule, balanced report signs, asOf on
 * the calendar, favorable report lifting the lot book cap so the quote reaches
 * cash, and the finance Night caller advancing the report through end_phase.
 * Run: bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-report-day-fixed.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  MARKET_REPORTS,
  reportStepBps,
} from '../../../../src/farmbench/engine/market-rhythm.ts';
import type { InventoryLotState } from '../../../../src/farmbench/engine/state/storage-state.ts';
import {
  createSession,
  invokeTool,
  sessionPhase,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const REPORT_DAY = 90;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function dayOfYear(month: number, day: number): number {
  let total = day;
  for (let index = 0; index < month - 1; index += 1) {
    total += DAYS_IN_MONTH[index] ?? 0;
  }
  return total;
}

function cornLot(id: string): InventoryLotState {
  return {
    id,
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 46_000,
    grade: 'US No. 1',
    moisturePct: 14,
    testWeight: 56,
    seedLotId: `SEED-${id}`,
    storageStructureId: 'elevator',
  };
}

async function sessionAtDay90Evening(lotId: string) {
  const run = await createRun({ seed: SEED });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: clockAtTick((REPORT_DAY - 1) * 4 + 2),
      inventory: [...run.state.inventory, cornLot(lotId)],
    },
  });
}

async function crossReportNight(
  session: Awaited<ReturnType<typeof sessionAtDay90Evening>>,
) {
  for (let guard = 0; guard < 6; guard += 1) {
    if (session.run.state.clock.day > REPORT_DAY) return;
    await invokeTool(session, 'end_phase');
  }
  throw new Error('failed to cross the report night');
}

async function ensureEvening(
  session: Awaited<ReturnType<typeof sessionAtDay90Evening>>,
) {
  for (let guard = 0; guard < 12; guard += 1) {
    if (sessionPhase(session) === 'reflection') {
      await invokeTool(session, 'end_day');
      continue;
    }
    if (session.run.state.clock.phase === 'evening') return;
    await invokeTool(session, 'end_phase');
  }
  throw new Error('failed to reach evening');
}

const catalog = await loadCatalogBundle();
const harvestDay: Record<string, number | null> = {
  corn: (() => {
    const crop = catalog.crops.crops.find((row) => row.id === 'corn');
    if (crop?.harvest?.kind !== 'date_range') return null;
    return dayOfYear(
      crop.harvest.window.start.month,
      crop.harvest.window.start.day,
    );
  })(),
  soybean: (() => {
    const crop = catalog.crops.crops.find((row) => row.id === 'soybean');
    if (crop?.harvest?.kind !== 'date_range') return null;
    return dayOfYear(
      crop.harvest.window.start.month,
      crop.harvest.window.start.day,
    );
  })(),
};
const reachable = MARKET_REPORTS.flatMap((report) =>
  report.crops
    .filter((crop) => {
      const start = harvestDay[crop];
      return start !== null && start !== undefined && report.day >= start;
    })
    .map((crop) => `${report.id}@${report.day}:${crop}`),
);

const lotId = 'L-PROBE-FIXED';
const session = await sessionAtDay90Evening(lotId);
const preQuote = await invokeTool(session, 'get_spot_quote', { lotId });
await crossReportNight(session);
await ensureEvening(session);
const postQuote = await invokeTool(session, 'get_spot_quote', { lotId });
const sale = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  lotId,
  quantity: 100,
});
const state = session.run.state;
const calendar = await invokeTool(session, 'manage_markets', {
  action: 'calendar',
});

console.log(
  JSON.stringify(
    {
      seed: SEED,
      steps: MARKET_REPORTS.map((report) => ({
        id: report.id,
        day: report.day,
        bps: reportStepBps(SEED, report.id, report.day, report.bandBps),
      })),
      harvestReachableReports: reachable,
      calendar: { asOf: calendar.data.asOf, reports: calendar.data.reports },
      reportPath: {
        appliedReports: state.extendedSystems?.marketRhythm?.appliedReports,
        noticeIds: state.notices
          .filter((notice) => notice.code === 'MARKET_REPORT')
          .map((notice) => notice.id),
        preQuote: preQuote.data,
        postQuote: postQuote.data,
        saleCode: sale.code,
        sale: {
          marketQuoteCentsPerUnit: sale.data?.marketQuoteCentsPerUnit,
          effectivePriceCentsPerUnit: sale.data?.effectivePriceCentsPerUnit,
          grossRevenueCents: sale.data?.grossRevenueCents,
        },
      },
    },
    null,
    2,
  ),
);
