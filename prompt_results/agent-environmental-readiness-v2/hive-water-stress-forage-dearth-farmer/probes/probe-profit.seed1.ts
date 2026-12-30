/**
 * Fixed-seed profit probe (seed 1) for the hive-water-stress lens.
 * Runs a 60-day hot dry nectar-season window with/without watering and
 * reports honey, colony health, colony value, NAV, and realised cash if the
 * honey is harvested and sold through the public tools.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createApiarySystem } from '../../../../src/farmbench/engine/bees.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();
const baseRun = await createRun({ seed: '1', catalog });
const apiary = createApiarySystem(catalog.apiary);

const START_DAY = 100;
const DAYS = 60;
const TICKS = DAYS * 4;

function withDrought(state: any): any {
  const startTick = (START_DAY - 1) * 4;
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-DROUGHT-MEDIUM',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: 0,
        day: START_DAY,
        phase: 'morning',
        startTick,
        expiresAtTick: startTick + TICKS + 4 * 30,
        severity: 'medium',
        affectedSystems: ['apiary', 'agronomy'],
      },
    ],
  };
}

async function runCase(watered: boolean) {
  const session = createSession(baseRun);
  await invokeTool(session, 'manage_bees', { action: 'establish' });
  let state = session.run.state;
  state = {
    ...state,
    clock: {
      ...state.clock,
      day: START_DAY,
      phase: 'morning',
      ticks: (START_DAY - 1) * 4,
    },
  };
  state = withDrought(state);
  const sessionAtStart = createSession({ ...baseRun, state });
  const cashStart = sessionAtStart.run.state.finance.cashCents;
  let waterSpendCents = 0;
  if (watered) {
    const res = await invokeTool(sessionAtStart, 'manage_bees', {
      action: 'water',
      colonyId: 'B-001',
      quantityL: 300,
      actionId: 'profit-pre',
    });
    if (res.code !== 'OK') throw new Error(`water failed: ${res.code}`);
    waterSpendCents = (res.data as any)?.costCents ?? 0;
    state = sessionAtStart.run.state;
  }
  for (let i = 0; i < TICKS; i++) {
    state = runTick(
      state,
      [apiary],
      { seed: '1', catalog },
      undefined,
      { validate: false },
    );
  }
  const colony = state.apiary[0];
  const nav = computeNav(state);
  const honeyKg = colony.colony.honeyKg;
  const honeyValueAtCatalogCents = Math.round(honeyKg * 500 * 2.20462262185);

  // Harvest and sell through the public tools to check the honey reaches cash.
  let harvest: any = null;
  let sale: any = null;
  const harvestState = {
    ...state,
    clock: {
      ...state.clock,
      phase: 'evening' as const,
      ticks: (state.clock.day - 1) * 4 + 2,
    },
  };
  const harvestSession = createSession({ ...baseRun, state: harvestState });
  const cashBeforeHarvest = harvestSession.run.state.finance.cashCents;
  const harvestRes = await invokeTool(harvestSession, 'manage_bees', {
    action: 'harvest',
  });
  harvest = {
    code: harvestRes.code,
    data: harvestRes.data,
  };
  if (harvestRes.code === 'OK') {
    const lot = harvestSession.run.state.inventory.find(
      (item: any) => item.productId === 'honey_extracted',
    );
    if (lot !== undefined) {
      const sellRes = await invokeTool(harvestSession, 'sell_product', {
        product: 'honey_extracted',
        quantity: lot.quantity,
        lotId: lot.id,
      });
      sale = {
        code: sellRes.code,
        data: sellRes.data,
        cashDeltaCents:
          harvestSession.run.state.finance.cashCents - cashBeforeHarvest,
      };
    }
  }

  return {
    watered,
    waterSpendCents,
    clockEnd: state.clock,
    final: {
      healthPct: colony.colony.healthPct,
      population: colony.colony.population,
      honeyKg,
      waterL: colony.colony.waterL,
      colonyValueCents: colony.valueCents,
      forageDearthTicks: colony.forageDearthTicks,
    },
    nav: {
      totalCents: nav.total,
      apiaryCents: nav.apiary,
      environmentalQualityCents: nav.environmentalQuality ?? null,
    },
    honeyValueAtCatalogCents,
    harvest: harvest
      ? {
          code: harvest.code,
          data: harvest.data,
          harvestedKg:
            harvest.data?.harvestedKg ?? harvest.data?.quantityKg ?? null,
        }
      : null,
    sale,
    cashStart,
  };
}

const dry = await runCase(false);
const wet = await runCase(true);

let tMaxSum = 0;
let tMinSum = 0;
let precipSum = 0;
for (let day = START_DAY; day < START_DAY + DAYS; day++) {
  const w = weatherForRunDay({ seed: '1', yearIndex: 0, day });
  tMaxSum += w.tMaxC;
  tMinSum += w.tMinC;
  precipSum += w.precipMm;
}

console.log(
  JSON.stringify(
    {
      seed: '1',
      window: { startDay: START_DAY, days: DAYS, ticks: TICKS },
      weatherSummary: {
        meanTMaxC: Math.round((tMaxSum / DAYS) * 10) / 10,
        meanTMinC: Math.round((tMinSum / DAYS) * 10) / 10,
        totalPrecipMm: Math.round(precipSum * 10) / 10,
      },
      dry,
      wet,
      delta: {
        honeyKg: wet.final.honeyKg - dry.final.honeyKg,
        healthPct: wet.final.healthPct - dry.final.healthPct,
        colonyValueCents:
          wet.final.colonyValueCents - dry.final.colonyValueCents,
        navTotalCents: wet.nav.totalCents - dry.nav.totalCents,
        honeyValueAtCatalogCents:
          wet.honeyValueAtCatalogCents - dry.honeyValueAtCatalogCents,
        waterSpendCents: wet.waterSpendCents,
      },
    },
    null,
    2,
  ),
);
