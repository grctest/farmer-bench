/**
 * Fixed-seed (1) dispatcher probe: orientation, report-day advance through the
 * live tick, post-report spot sale, caller-price rejection and real settlement.
 * Run: bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-dispatcher-report-sale.ts
 * No test suite, no provider: createRun(seed 1) + real dispatcher tools.
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  MARKET_REPORTS,
  reportStepBps,
} from '../../../../src/farmbench/engine/market-rhythm.ts';
import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { assertLedgerBalanced } from '../../../../src/farmbench/engine/ledger.ts';
import { COUNTERPARTY } from '../../../../src/farmbench/engine/reputation.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import type { InventoryLotState } from '../../../../src/farmbench/engine/state/storage-state.ts';
import {
  createSession,
  invokeTool,
  sessionPhase,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const PRIMARY_SEED = '1';
const FAVORABLE_SEED = '4';
const REPORT_DAY = 90;

const lot = (id: string, valueCents: number): InventoryLotState => ({
  id,
  productId: 'corn',
  quantity: 100,
  unit: 'bu',
  valueCents,
  grade: 'US No. 1',
  moisturePct: 14,
  testWeight: 56,
});

async function sessionAt(
  seed: string,
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night',
  inventoryLot: InventoryLotState,
  disableMarketRhythm = false,
): Promise<ToolSession> {
  const run = await createRun({ seed });
  const clock = clockAtTick(
    (day - 1) * 4 +
      ['morning', 'afternoon', 'evening', 'night'].indexOf(phase),
  );
  return createSession(
    {
      ...run,
      state: {
        ...run.state,
        clock,
        inventory: [...run.state.inventory, inventoryLot],
      },
    },
    undefined,
    undefined,
    disableMarketRhythm ? { disableMarketRhythm: true } : {},
  );
}

async function ensureEvening(session: ToolSession): Promise<void> {
  for (let guard = 0; guard < 20; guard += 1) {
    if (sessionPhase(session) === 'reflection') {
      await invokeTool(session, 'end_day');
      continue;
    }
    if (session.run.state.clock.phase === 'evening') return;
    await invokeTool(session, 'end_phase');
  }
  throw new Error('failed to reach evening');
}

function standing(session: ToolSession): number {
  return getBuyerStanding(session.run.state, COUNTERPARTY.elevator).score;
}

// 1. Default session orientation (day 1, no sale yet).
const defaultSession = createSession(await createRun({ seed: PRIMARY_SEED }));
const defaultCalendar = await invokeTool(defaultSession, 'manage_markets', {
  action: 'calendar',
});
const inputMarket = await invokeTool(defaultSession, 'get_input_market', {});
const defaultObservation = await invokeTool(defaultSession, 'get_observation', {});
const inputMarketData = inputMarket.data as {
  marketStatus?: { rhythm?: unknown };
};

// 2. Report-day variant: compare a normal session with the report step against
// an identical session with rhythm disabled (no report), isolating the report.
async function runVariant(
  seed: string,
  bookValuePerBu: number,
): Promise<Record<string, unknown>> {
  const reportId = 'planting_intentions';
  const seededBps = reportStepBps(seed, reportId, REPORT_DAY);
  const lotId = `L-PROBE-${seed}-${bookValuePerBu}`;

  const quiet = await sessionAt(
    seed,
    REPORT_DAY,
    'morning',
    lot(`${lotId}-QUIET`, bookValuePerBu * 100),
    true,
  );
  await ensureEvening(quiet);
  const quietDay90Quote = quiet.run.state.market?.pricesCents.corn ?? 0;
  await invokeTool(quiet, 'end_phase'); // cross midnight: close only, no report
  await ensureEvening(quiet);
  const quietQuoteTool = await invokeTool(quiet, 'get_spot_quote', {
    lotId: `${lotId}-QUIET`,
  });
  const quietQuote = quiet.run.state.market?.pricesCents.corn ?? 0;
  const quietCashBefore = quiet.run.state.finance.cashCents;
  const quietSale = await invokeTool(quiet, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId: `${lotId}-QUIET`,
  });
  const quietCashAfter = quiet.run.state.finance.cashCents;

  const reported = await sessionAt(
    seed,
    REPORT_DAY,
    'morning',
    lot(lotId, bookValuePerBu * 100),
  );
  await ensureEvening(reported);
  const reportedDay90Quote = reported.run.state.market?.pricesCents.corn ?? 0;
  const beforeApplied =
    reported.run.state.extendedSystems?.marketRhythm?.appliedReports ?? [];
  await invokeTool(reported, 'end_phase'); // cross midnight: close + report
  await ensureEvening(reported);
  const afterState = reported.run.state;
  const reportedQuote = afterState.market?.pricesCents.corn ?? 0;
  const appliedReports =
    afterState.extendedSystems?.marketRhythm?.appliedReports ?? [];
  const appliedBps =
    afterState.extendedSystems?.marketRhythm?.appliedReportBps?.[
      `${reportId}@0`
    ] ?? null;
  const notice = afterState.notices.find(
    (row) => row.id === `NOTICE-MARKET-REPORT-${reportId}-0`,
  );
  const calendarAfter = await invokeTool(reported, 'manage_markets', {
    action: 'calendar',
  });
  const quoteTool = await invokeTool(reported, 'get_spot_quote', { lotId });
  const cashBeforeForged = afterState.finance.cashCents;
  const forged = await invokeTool(reported, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId,
    priceCents: 999_999,
  });
  const cashAfterForged = reported.run.state.finance.cashCents;
  const cashBeforeSale = reported.run.state.finance.cashCents;
  const navBeforeSale = computeNav(reported.run.state).total;
  const standingBefore = standing(reported);
  const sale = await invokeTool(reported, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId,
  });
  const cashAfterSale = reported.run.state.finance.cashCents;
  const navAfterSale = computeNav(reported.run.state).total;
  const standingAfter = standing(reported);
  let ledgerBalanced = true;
  try {
    assertLedgerBalanced(reported.run.state.ledger);
  } catch {
    ledgerBalanced = false;
  }

  return {
    seed,
    bookValuePerBu,
    seededStepBps: seededBps,
    day90Quotes: { quiet: quietDay90Quote, reported: reportedDay90Quote },
    quietCounterfactual: {
      quote: quietQuote,
      spotQuote: quietQuoteTool.data,
      saleCode: quietSale.code,
      effectivePriceCentsPerUnit: (
        quietSale.data as { effectivePriceCentsPerUnit?: number } | null
      )?.effectivePriceCentsPerUnit,
      grossRevenueCents: (quietSale.data as { grossRevenueCents?: number } | null)
        ?.grossRevenueCents,
      cashDeltaCents: quietCashAfter - quietCashBefore,
    },
    reportPath: {
      beforeApplied,
      quote: reportedQuote,
      appliedReports,
      appliedBps,
      notice: notice ?? null,
      quoteTool: quoteTool.data,
      calendar: calendarAfter.data,
      expectedQuote: Math.max(1, Math.round(quietQuote * (1 + seededBps / 10_000))),
      callerPriceRejection: {
        code: forged.code,
        rejectionCode: (forged.data as { rejectionCode?: string } | null)
          ?.rejectionCode,
        ignoredArgs: (forged.data as { ignoredArgs?: string[] } | null)
          ?.ignoredArgs,
        cashUnchanged: cashAfterForged === cashBeforeForged,
      },
      saleCode: sale.code,
      effectivePriceCentsPerUnit: (
        sale.data as { effectivePriceCentsPerUnit?: number } | null
      )?.effectivePriceCentsPerUnit,
      priceCentsPerUnit: (sale.data as { priceCentsPerUnit?: number } | null)
        ?.priceCentsPerUnit,
      grossRevenueCents: (sale.data as { grossRevenueCents?: number } | null)
        ?.grossRevenueCents,
      revenueCents: (sale.data as { revenueCents?: number } | null)
        ?.revenueCents,
      netRevenueCents: (sale.data as { netRevenueCents?: number } | null)
        ?.netRevenueCents,
      frictionCents: (sale.data as { frictionCents?: number } | null)
        ?.frictionCents,
      cashDeltaCents: cashAfterSale - cashBeforeSale,
      navDeltaCents: navAfterSale - navBeforeSale,
      standingBefore,
      standingAfter,
      standingDelta: standingAfter - standingBefore,
      ledgerBalanced,
    },
    reportEffect: {
      quoteDeltaCents: reportedQuote - quietQuote,
      expectedQuoteDeltaCents: Math.round(quietQuote * (seededBps / 10_000)),
      proceedsDeltaCents:
        ((sale.data as { grossRevenueCents?: number } | null)
          ?.grossRevenueCents ?? 0) -
        ((quietSale.data as { grossRevenueCents?: number } | null)
          ?.grossRevenueCents ?? 0),
      effectivePriceDeltaCents:
        ((sale.data as { effectivePriceCentsPerUnit?: number } | null)
          ?.effectivePriceCentsPerUnit ?? 0) -
        ((quietSale.data as { effectivePriceCentsPerUnit?: number } | null)
          ?.effectivePriceCentsPerUnit ?? 0),
      upsideClippedAtBook:
        seededBps > 0 &&
        reportedQuote > bookValuePerBu &&
        ((sale.data as { effectivePriceCentsPerUnit?: number } | null)
          ?.effectivePriceCentsPerUnit ?? 0) === bookValuePerBu,
      downsidePassedThrough:
        seededBps < 0 &&
        ((sale.data as { effectivePriceCentsPerUnit?: number } | null)
          ?.effectivePriceCentsPerUnit ?? 0) < bookValuePerBu,
    },
  };
}

const variants = [
  await runVariant(PRIMARY_SEED, 460),
  await runVariant(PRIMARY_SEED, 600),
  await runVariant(FAVORABLE_SEED, 460),
];

console.log(
  JSON.stringify(
    {
      primarySeed: PRIMARY_SEED,
      report: MARKET_REPORTS.find((row) => row.id === 'planting_intentions'),
      orientation: {
        enabledBy: defaultSession.marketRhythmEnabledBy,
        seam: defaultSession.run.state.extendedSystems?.marketRhythm ?? null,
        calendarCode: defaultCalendar.code,
        calendar: defaultCalendar.data,
        inputMarketRhythm: inputMarketData.marketStatus?.rhythm ?? null,
        observationClock:
          defaultObservation.code === 'OK'
            ? {
                yearIndex: (defaultObservation.data as { yearIndex?: number })
                  .yearIndex,
                day: (defaultObservation.data as { day?: number }).day,
                phase: (defaultObservation.data as { phase?: string }).phase,
              }
            : null,
      },
      variants,
    },
    null,
    2,
  ),
);
