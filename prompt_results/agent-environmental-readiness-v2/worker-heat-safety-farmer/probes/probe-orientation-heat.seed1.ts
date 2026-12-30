/**
 * Fixed-seed probe for the worker-heat-safety farmer lens (prompt 58):
 * stage 1 orientation and stage 2 heat response.
 * Run: bun prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/probes/probe-orientation-heat.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { dailyWeather, weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import {
  HEAT_STRESS_TEMP_C,
  heatInjuryFactor,
  safetyIncidentRate,
} from '../../../../src/farmbench/engine/safety-system.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function stateAtDay(day: number): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'morning', ticks: (day - 1) * 4 },
  };
}

// ---------- stage 1: orientation on an empty day-1 farm ----------
const day1 = createSession(run);
const safetyEmpty = await invokeTool(day1, 'get_safety_status', {});
await invokeTool(day1, 'hire_worker', { role: 'operator', workerId: 'W-1', skill: 0.9 });
const safetyHired = await invokeTool(day1, 'get_safety_status', {});
await invokeTool(day1, 'buy_ppe', { ppeId: 'gloves', quantity: 1 });
const safetyPpe = await invokeTool(day1, 'get_safety_status', {});
const exposureDay1 = await invokeTool(day1, 'get_worker_exposure', { workerId: 'W-1' });

// ---------- stage 2: live temperature -> heat factor -> hazard rate ----------
// Full-year scan on the authoritative regime-aware weather read.
const hotDays: { day: number; tMaxC: number; heatFactor: number }[] = [];
for (let day = 1; day <= 365; day++) {
  const tMaxC = weatherForRunDay({
    seed,
    climate: run.state.climate,
    yearIndex: 0,
    day,
  }).tMaxC;
  if (tMaxC > HEAT_STRESS_TEMP_C) {
    hotDays.push({ day, tMaxC, heatFactor: heatInjuryFactor(tMaxC) });
  }
}

// Day 96 is a seed-1 day where the regime-aware read (settlement) and the raw
// dailyWeather read disagree strongly; compare both public readouts there.
const day96 = stateAtDay(96);
const day96Session = createSession({ ...run, state: day96 });
await invokeTool(day96Session, 'hire_worker', { role: 'operator', workerId: 'W-1', skill: 0.9 });
const safetyDay96 = await invokeTool(day96Session, 'get_safety_status', {});
const exposureDay96 = await invokeTool(day96Session, 'get_worker_exposure', { workerId: 'W-1' });

const raw96 = dailyWeather(seed, 96);
const regime96 = weatherForRunDay({ seed, climate: run.state.climate, yearIndex: 0, day: 96 });

// Pure heat-response table: below/at/above the 32 C threshold.
const heatTable = [20, 31.9, 32, 33, 36, 38.4, 41].map((tMaxC) => ({
  tMaxC,
  heatFactor: heatInjuryFactor(tMaxC),
  incidentRateUncertifiedBase0_0002_ppe0_35:
    safetyIncidentRate(false, 0.0002, 0, 0.35) * heatInjuryFactor(tMaxC),
  incidentRateCertified:
    safetyIncidentRate(true, 0.0002, 0, 0.35) * heatInjuryFactor(tMaxC),
}));

const out = {
  seed,
  stage1: {
    empty: {
      code: safetyEmpty.code,
      data: safetyEmpty.data,
    },
    afterHire: {
      code: safetyHired.code,
      workers: (safetyHired.data as any)?.workers,
      strainExposure: (safetyHired.data as any)?.strainExposure,
      ppe: (safetyHired.data as any)?.ppe,
    },
    afterPpe: {
      ppe: (safetyPpe.data as any)?.ppe,
      ppeStock: (safetyPpe.data as any)?.ppeStock,
      strainExposure: (safetyPpe.data as any)?.strainExposure,
    },
    exposureDay1: {
      code: exposureDay1.code,
      exposure: (exposureDay1.data as any)?.exposure,
      incidents: (exposureDay1.data as any)?.incidents,
      capacityOwnerHours: (exposureDay1.data as any)?.capacity?.ownerHours,
    },
  },
  stage2: {
    thresholdC: HEAT_STRESS_TEMP_C,
    hotDayCount: hotDays.length,
    hottestTen: [...hotDays].sort((a, b) => b.tMaxC - a.tMaxC).slice(0, 10),
    heatTable,
    day96Discrepancy: {
      day: 96,
      rawDailyWeatherTMaxC: raw96.tMaxC,
      regimeAwareTMaxC: regime96.tMaxC,
      settlementHeatFactor: heatInjuryFactor(regime96.tMaxC),
      getSafetyStatusHeatFactor: (safetyDay96.data as any)?.heatFactor,
      getWorkerExposureHeatFactor: (exposureDay96.data as any)?.exposure?.heatFactor,
    },
  },
};

console.log(JSON.stringify(out, null, 2));
