/**
 * Fixed-seed 365-day season probe for the grain-bin dust-fire farmer lens
 * (prompt 51): does cooling and drying beat a hot wet bin, and does the wet
 * clock block the draining/drying remedy?
 *
 * Runs the real market Night pass for days 1..365 on seed 1, then settles the
 * final lot through the public `sell_spot` dispatcher.
 * Run: bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import { aerationEquilibriumMoisturePct } from '../../../../src/farmbench/engine/drying.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function initialLot(
  overrides: Record<string, unknown> = {},
): FarmState {
  const wetClock = {
    wetHoldingHours: 0,
    wetHoldingLimitHours: 72,
  };
  const removeWetClock =
    Object.hasOwn(overrides, 'wetHoldingHours') &&
    overrides['wetHoldingHours'] === undefined;
  const lot = {
    id: 'LOT-365',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    storageStructureId: 'BIN-365',
    grainTemperatureC: 30,
    ...(removeWetClock ? {} : wetClock),
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 22,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  };
  if (removeWetClock) {
    delete (lot as Record<string, unknown>)['wetHoldingHours'];
    delete (lot as Record<string, unknown>)['wetHoldingLimitHours'];
  }
  return {
    ...run.state,
    clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-365',
        name: 'Season bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [lot] as FarmState['inventory'],
  };
}

interface PolicyTrace {
  readonly policy: string;
  readonly actionCodes: Record<string, number>;
  readonly firstActionError?: unknown;
  readonly actions: number;
  readonly spendCents: number;
  readonly moistureEnd: number | null;
  readonly quantityEnd: number;
  readonly gradeEnd: string | null;
  readonly wetHoursEnd: number | null;
  readonly saleCode: string | null;
  readonly saleData?: unknown;
  readonly saleNetCents: number;
  readonly netOfSpendCents: number;
}

async function runPolicy(
  policy: 'hot-bin' | 'dry-at-harvest' | 'dry-no-wet-clock' | 'weather-aeration',
): Promise<PolicyTrace> {
  let state = initialLot(
    policy === 'dry-no-wet-clock'
      ? { wetHoldingHours: undefined, wetHoldingLimitHours: undefined }
      : {},
  );
  const actionCodes: Record<string, number> = {};
  let actions = 0;
  let spendCents = 0;
  let firstActionError: unknown;

  if (policy === 'dry-at-harvest' || policy === 'dry-no-wet-clock') {
    const session = createSession({ ...run, state });
    const cashBefore = session.run.state.finance.cashCents;
    const r = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-365',
      targetMoisturePct: 15,
    });
    actionCodes[r.code] = (actionCodes[r.code] ?? 0) + 1;
    actions += 1;
    if (r.code !== 'OK' && firstActionError === undefined) firstActionError = r.data;
    spendCents += cashBefore - session.run.state.finance.cashCents;
    state = session.run.state;
  }

  for (let day = 1; day <= 365; day++) {
    if (policy === 'weather-aeration') {
      const lot = state.inventory.find((l) => l.id === 'LOT-365');
      const weather = weatherForRunDay({ seed, yearIndex: 0, day });
      const eq = aerationEquilibriumMoisturePct(
        (weather.tMinC + weather.tMaxC) / 2,
        weather.relativeHumidityPct,
      );
      if (
        lot !== undefined &&
        typeof lot.moisturePct === 'number' &&
        lot.quantity > 0 &&
        eq < lot.moisturePct - 0.5
      ) {
        const session = createSession({ ...run, state });
        const cashBefore = session.run.state.finance.cashCents;
        const r = await invokeTool(session, 'manage_storage', {
          action: 'aerate',
          lotId: 'LOT-365',
          airflowHours: 24,
        });
        actionCodes[r.code] = (actionCodes[r.code] ?? 0) + 1;
        actions += 1;
        if (r.code !== 'OK' && firstActionError === undefined) firstActionError = r.data;
        spendCents += cashBefore - session.run.state.finance.cashCents;
        state = session.run.state;
      }
    }
    const lotNow = state.inventory.find((l) => l.id === 'LOT-365');
    if (lotNow === undefined || lotNow.quantity <= 0) break;
    state = {
      ...state,
      clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
    };
    state = runTick(state, market, { seed }, undefined, { validate: false });
  }

  const lot = state.inventory.find((l) => l.id === 'LOT-365');
  const endState: FarmState = {
    ...state,
    clock: { ...state.clock, yearIndex: 0, day: 365, phase: 'evening', ticks: 365 * 4 - 2 },
  };
  const session = createSession({ ...run, state: endState });
  const cashBefore = session.run.state.finance.cashCents;
  const quantity = Math.max(1, Math.floor(lot?.quantity ?? 0));
  const sale = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'LOT-365',
    quantity,
  });
  const saleData = sale.data as any;
  const saleNet = session.run.state.finance.cashCents - cashBefore;
  return {
    policy,
    actionCodes,
    ...(firstActionError === undefined ? {} : { firstActionError }),
    actions,
    spendCents,
    moistureEnd:
      typeof lot?.moisturePct === 'number' ? lot.moisturePct : null,
    quantityEnd: lot?.quantity ?? 0,
    gradeEnd: lot?.grade ?? null,
    wetHoursEnd:
      typeof lot?.wetHoldingHours === 'number' ? lot.wetHoldingHours : null,
    saleCode: sale.code,
    saleData: sale.code === 'OK' ? null : sale.data,
    saleNetCents: saleNet,
    netOfSpendCents: saleNet - spendCents,
  };
}

const out: Record<string, unknown> = { seed, window: { startDay: 1, endDay: 365 } };
out.hotBin = await runPolicy('hot-bin');
out.dryAtHarvest = await runPolicy('dry-at-harvest');
out.dryNoWetClock = await runPolicy('dry-no-wet-clock');
out.weatherAeration = await runPolicy('weather-aeration');
const hot = out.hotBin as PolicyTrace;
const dry = out.dryAtHarvest as PolicyTrace;
const dryNoClock = out.dryNoWetClock as PolicyTrace;
const aer = out.weatherAeration as PolicyTrace;
out.comparison = {
  dryMinusHotCents: dry.netOfSpendCents - hot.netOfSpendCents,
  dryNoClockMinusHotCents: dryNoClock.netOfSpendCents - hot.netOfSpendCents,
  aerationMinusHotCents: aer.netOfSpendCents - hot.netOfSpendCents,
};

console.log(JSON.stringify(out, null, 2));
