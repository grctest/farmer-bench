/**
 * Sales-readiness v2 report-day-announcement regressions: the report calendar
 * is harvest-aligned, report directions are balanced, a favorable report lifts
 * the lot book cap so the quote reaches cash, the calendar exposes asOf, and
 * the finance-system Night caller actually advances the report.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  enableMarketRhythm,
  MARKET_REPORTS,
  marketRhythmStatus,
  reportStepBps,
} from '../../src/farmbench/engine/market-rhythm.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  sessionPhase,
  type ToolSession,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const SEED = '1';
const REPORT_ID = 'planting_intentions';
const REPORT_DAY = 90;

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dayOfYear(month: number, day: number): number {
  let total = day;
  for (let index = 0; index < month - 1; index += 1) {
    total += DAYS_IN_MONTH[index] ?? 0;
  }
  return total;
}

function cornLot(id: string, valueCents: number): InventoryLotState {
  return {
    id,
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents,
    grade: 'US No. 1',
    moisturePct: 14,
    testWeight: 56,
    seedLotId: `SEED-${id}`,
    storageStructureId: 'elevator',
  };
}

async function sessionAtDay90Evening(
  lotId: string,
  valueCents: number,
  disableMarketRhythm = false,
): Promise<ToolSession> {
  const run = await createRun({ seed: SEED });
  const clock = clockAtTick((REPORT_DAY - 1) * 4 + 2);
  const state: FarmState = {
    ...run.state,
    clock,
    inventory: [...run.state.inventory, cornLot(lotId, valueCents)],
  };
  return createSession(
    { ...run, state },
    undefined,
    undefined,
    disableMarketRhythm ? { disableMarketRhythm: true } : {},
  );
}

async function crossReportNight(session: ToolSession): Promise<void> {
  for (let guard = 0; guard < 6; guard += 1) {
    if (session.run.state.clock.day > REPORT_DAY) return;
    await invokeTool(session, 'end_phase');
  }
  throw new Error('failed to cross the report night');
}

async function ensureEvening(session: ToolSession): Promise<void> {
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

describe('F1 report calendar is harvest-aligned', () => {
  test('at least one report day lands at or after its crop harvest start', async () => {
    const catalog = await loadCatalogBundle();
    const harvestStart = (cropId: string): number | null => {
      const crop = catalog.crops.crops.find((row) => row.id === cropId);
      if (crop?.harvest?.kind !== 'date_range') return null;
      if ((crop.harvest.year_offset ?? 0) !== 0) return null;
      return dayOfYear(
        crop.harvest.window.start.month,
        crop.harvest.window.start.day,
      );
    };
    const alias: Record<string, string> = {
      corn: 'corn',
      soybean: 'soybean',
      wheat: 'winter_wheat',
    };
    const reachable = MARKET_REPORTS.some((report) =>
      report.crops.some((crop) => {
        const catalogId = alias[crop] ?? crop;
        const start = harvestStart(catalogId);
        return start !== null && report.day >= start;
      }),
    );
    expect(reachable).toBe(true);
  });
});

describe('F3 report directions are balanced and bounded', () => {
  test('every seed and year has both favorable and adverse reports', () => {
    for (const seed of ['1', '2', '3', '4']) {
      const steps = MARKET_REPORTS.map((report) =>
        reportStepBps(seed, report.id, report.day, report.bandBps),
      );
      for (const [index, step] of steps.entries()) {
        const report = MARKET_REPORTS[index];
        expect(Math.abs(step)).toBeLessThanOrEqual(report?.bandBps ?? 0);
      }
      expect(steps.some((step) => step > 0)).toBe(true);
      expect(steps.some((step) => step < 0)).toBe(true);
    }
  });
});

describe('F5 calendar reports its own clock position', () => {
  test('marketRhythmStatus includes asOf when enabled and disabled', async () => {
    const run = await createRun({ seed: SEED });
    const disabledStatus = marketRhythmStatus(run.state);
    expect(disabledStatus.enabled).toBe(false);
    expect(disabledStatus.asOf).toEqual({
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
      phase: run.state.clock.phase,
    });
    const enabledStatus = marketRhythmStatus(enableMarketRhythm(run.state));
    expect(enabledStatus.enabled).toBe(true);
    expect(enabledStatus.asOf.day).toBe(run.state.clock.day);

    const session = createSession(run);
    const calendar = await invokeTool(session, 'manage_markets', {
      action: 'calendar',
    });
    expect(calendar.code).toBe('OK');
    const data = calendar.data as {
      asOf?: { day: number; phase: string; yearIndex: number };
    };
    expect(data.asOf).toEqual({
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
      phase: run.state.clock.phase,
    });
  });
});

describe('F2 favorable report reaches cash', () => {
  test('sell_spot pays the post-report quote above the pre-report book cap', async () => {
    const lotId = 'L-REPORT-FAVORABLE';
    const session = await sessionAtDay90Evening(lotId, 46_000);
    const preQuote = await invokeTool(session, 'get_spot_quote', { lotId });
    expect(preQuote.code).toBe('OK');
    const preData = preQuote.data as {
      priceCentsPerUnit: number;
    };
    expect(preData.priceCentsPerUnit).toBe(460);

    await crossReportNight(session);
    const afterState = session.run.state;
    expect(afterState.extendedSystems?.marketRhythm?.appliedReports).toContain(
      `${REPORT_ID}@0`,
    );
    const bps = reportStepBps(SEED, REPORT_ID, REPORT_DAY);
    expect(bps).toBeGreaterThan(0);

    await ensureEvening(session);
    const postQuote = await invokeTool(session, 'get_spot_quote', { lotId });
    expect(postQuote.code).toBe('OK');
    const postData = postQuote.data as {
      priceCentsPerUnit: number;
      effectivePriceCentsPerUnit: number;
      marketQuoteCentsPerUnit: number;
      bookCapped?: boolean;
    };
    expect(postData.bookCapped).toBe(false);
    expect(postData.effectivePriceCentsPerUnit).toBe(
      postData.priceCentsPerUnit,
    );
    expect(postData.priceCentsPerUnit).toBeGreaterThan(
      preData.priceCentsPerUnit,
    );

    const sale = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId,
      quantity: 100,
    });
    expect(sale.code).toBe('OK');
    const saleData = sale.data as {
      effectivePriceCentsPerUnit: number;
      marketQuoteCentsPerUnit: number;
      grossRevenueCents: number;
    };
    expect(saleData.effectivePriceCentsPerUnit).toBe(
      postData.effectivePriceCentsPerUnit,
    );
    expect(saleData.marketQuoteCentsPerUnit).toBe(
      postData.marketQuoteCentsPerUnit,
    );
    expect(saleData.grossRevenueCents).toBe(
      saleData.effectivePriceCentsPerUnit * 100,
    );
  });

  test('a quiet (rhythm-disabled) lot stays book-capped', async () => {
    const lotId = 'L-REPORT-QUIET';
    const session = await sessionAtDay90Evening(lotId, 46_000, true);
    await crossReportNight(session);
    expect(
      session.run.state.extendedSystems?.marketRhythm?.appliedReports ?? [],
    ).toEqual([]);
    const quote = await invokeTool(session, 'get_spot_quote', { lotId });
    const data = quote.data as {
      priceCentsPerUnit: number;
      bookCapped?: boolean;
    };
    expect(data.bookCapped).toBe(true);
    expect(data.priceCentsPerUnit).toBe(460);
  });
});

describe('F6 finance Night caller advances the report', () => {
  test('end_phase crosses the report night, emits a notice and moves corn', async () => {
    const session = await sessionAtDay90Evening('L-REPORT-CALLER', 46_000);
    const quiet = await sessionAtDay90Evening(
      'L-REPORT-CALLER-QUIET',
      46_000,
      true,
    );
    await crossReportNight(session);
    await crossReportNight(quiet);
    const state = session.run.state;
    expect(state.extendedSystems?.marketRhythm?.appliedReports).toContain(
      `${REPORT_ID}@0`,
    );
    const bps = reportStepBps(SEED, REPORT_ID, REPORT_DAY);
    expect(
      state.extendedSystems?.marketRhythm?.appliedReportBps?.[`${REPORT_ID}@0`],
    ).toBe(bps);
    expect(
      state.notices.some((notice) => notice.code === 'MARKET_REPORT'),
    ).toBe(true);
    const quietCorn = quiet.run.state.market?.pricesCents.corn ?? 0;
    const expected = Math.max(1, Math.round(quietCorn * (1 + bps / 10_000)));
    expect(state.market?.pricesCents.corn).toBe(expected);
  });
});

describe('F7 report timing is documented', () => {
  test('manage_markets and place_limit_order describe the next-morning timing', () => {
    const manage = findTool('manage_markets');
    const limit = findTool('place_limit_order');
    if (manage === undefined || limit === undefined) {
      throw new TypeError('missing market tool');
    }
    expect(manage.description).toContain('following morning');
    expect(limit.description).toContain('pre-report close');
  });
});
