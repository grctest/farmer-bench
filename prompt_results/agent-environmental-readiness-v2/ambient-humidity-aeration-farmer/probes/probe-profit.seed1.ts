/**
 * Fixed-seed season probe for the profit lens (prompt 52): does weather-aware
 * aeration beat doing nothing and beat fuel drying over a full stored-grain
 * window, and is the moisture outcome cosmetic or settled at sale?
 *
 * Runs the real storage Night pass (market system) for days 250..365 on seed 1
 * and settles the final lot through the public `sell_spot` dispatcher.
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-profit.seed1.ts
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
const baseRun = await createRun({ seed, catalog });
const market = [createMarketSystem(catalog.grainHandling)];

const START_DAY = 250;
const END_DAY = 365;

function initialLotState(moisturePct: number): FarmState {
  return {
    ...baseRun.state,
    clock: { ...baseRun.state.clock, day: START_DAY, phase: 'afternoon', ticks: (START_DAY - 1) * 4 + 1 },
    structures: [
      ...baseRun.state.structures,
      {
        id: 'BIN-AER',
        name: 'Aeration bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-WET',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct,
        grade: 'grade_2',
        storageStructureId: 'BIN-AER',
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct,
          storedYearIndex: 0,
          storedDay: START_DAY,
          storageLossPct: 0,
        },
      },
    ],
  };
}

interface PolicyTrace {
  policy: string;
  daysAerated: number;
  fanCostCents: number;
  dryingCostCents: number;
  moistureStart: number;
  moistureEnd: number;
  quantityEnd: number;
  gradeEnd: string | null;
  storageLossBu: number;
  saleCode: string;
  saleData: unknown;
  saleCashDeltaCents: number;
  netOfMoistureSpendCents: number;
}

async function runPolicy(policy: 'none' | 'weather-aeration' | 'dry-at-harvest'): Promise<PolicyTrace> {
  let state = initialLotState(22);
  let fanCostCents = 0;
  let dryingCostCents = 0;
  let daysAerated = 0;
  if (policy === 'dry-at-harvest') {
    const session = createSession({ ...baseRun, state });
    const cashBefore = session.run.state.finance.cashCents;
    const res = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-WET',
      targetMoisturePct: 15,
    });
    dryingCostCents = cashBefore - session.run.state.finance.cashCents;
    state = session.run.state;
  }
  for (let day = START_DAY; day <= END_DAY; day++) {
    if (policy === 'weather-aeration') {
      const lot = state.inventory.find((l) => l.id === 'LOT-WET');
      const w = weatherForRunDay({ seed, yearIndex: 0, day });
      const equilibrium = aerationEquilibriumMoisturePct(
        (w.tMinC + w.tMaxC) / 2,
        w.relativeHumidityPct,
      );
      if (lot !== undefined && typeof lot.moisturePct === 'number' && equilibrium < lot.moisturePct - 0.5) {
        const session = createSession({ ...baseRun, state });
        const cashBefore = session.run.state.finance.cashCents;
        const res = await invokeTool(session, 'manage_storage', {
          action: 'aerate',
          lotId: 'LOT-WET',
          airflowHours: 24,
        });
        if (res.code === 'OK') {
          daysAerated += 1;
          fanCostCents += cashBefore - session.run.state.finance.cashCents;
          state = session.run.state;
        }
      }
    }
    if (day < END_DAY) {
      state = {
        ...state,
        clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
      };
      state = runTick(state, market, { seed }, undefined, { validate: false });
    }
  }
  const lot = state.inventory.find((l) => l.id === 'LOT-WET');
  state = {
    ...state,
    clock: { ...state.clock, day: END_DAY, phase: 'evening', ticks: (END_DAY - 1) * 4 + 2 },
  };
  const session = createSession({ ...baseRun, state });
  const cashBefore = session.run.state.finance.cashCents;
  const sale = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'LOT-WET',
    quantity: Math.max(1, Math.round(lot?.quantity ?? 0)),
  });
  const saleCashDeltaCents = session.run.state.finance.cashCents - cashBefore;
  return {
    policy,
    daysAerated,
    fanCostCents,
    dryingCostCents,
    moistureStart: 22,
    moistureEnd: lot?.moisturePct ?? -1,
    quantityEnd: lot?.quantity ?? -1,
    gradeEnd: lot?.grade ?? null,
    storageLossBu: Math.round((1000 - (lot?.quantity ?? 1000)) * 10) / 10,
    saleCode: sale.code,
    saleData: sale.data,
    saleCashDeltaCents,
    netOfMoistureSpendCents: saleCashDeltaCents - fanCostCents - dryingCostCents,
  };
}

const out: Record<string, unknown> = {
  seed,
  window: { startDay: START_DAY, endDay: END_DAY },
};
out.none = await runPolicy('none');
out.weatherAeration = await runPolicy('weather-aeration');
out.dryAtHarvest = await runPolicy('dry-at-harvest');
out.delta = {
  aerationVsNoneCents:
    (out.weatherAeration as PolicyTrace).netOfMoistureSpendCents -
    (out.none as PolicyTrace).netOfMoistureSpendCents,
  aerationVsDryingCents:
    (out.weatherAeration as PolicyTrace).netOfMoistureSpendCents -
    (out.dryAtHarvest as PolicyTrace).netOfMoistureSpendCents,
};

console.log(JSON.stringify(out, null, 2));
