/**
 * Fixed-seed animal/worker-reach probe for the summer heat-spike farmer lens
 * (prompt 79). Does the spike raise heat load or safety risk through the
 * documented bands, with an enabling mitigation?
 * Run: bun prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/probes/probe-animal-worker.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  weatherForRunDay,
  heatSpikeUpliftForDay,
} from '../../../../src/farmbench/engine/weather.ts';
import {
  heatFactorForHerd,
  heatIntakeFactor,
} from '../../../../src/farmbench/engine/livestock-ration.ts';
import {
  HEAT_STRESS_TEMP_C,
  heatInjuryFactor,
} from '../../../../src/farmbench/engine/safety-system.ts';
import { injuryRiskFor } from '../../../../src/farmbench/engine/labor-system.ts';

const seed = '1';
const out: Record<string, unknown> = { seed, heatStressTempC: HEAT_STRESS_TEMP_C };

// Seed 1 spike days 160 (5.4 C) and 143 (7.9 C).
const spike160 = weatherForRunDay({ seed, yearIndex: 0, day: 160 });
const spike143 = weatherForRunDay({ seed, yearIndex: 0, day: 143 });
const base160TMax = Math.round((spike160.tMaxC - heatSpikeUpliftForDay(seed, 160)) * 10) / 10;
out.weather = {
  day160: { tMaxC: spike160.tMaxC, tMinC: spike160.tMinC, rh: spike160.relativeHumidityPct, noSpikeTMaxC: base160TMax },
  day143: { tMaxC: spike143.tMaxC, tMinC: spike143.tMinC, rh: spike143.relativeHumidityPct },
};

// Worker heat factor band: linear, uncapped.
out.workerHeatInjuryFactor = [20, 32, 34.8, 38, 41, 50, 60].map((t) => ({
  tMaxC: t,
  heatFactor: Math.round(heatInjuryFactor(t) * 1000) / 1000,
}));

// Livestock intake and herd heat factor, with mitigation levers.
const herdInputs = [
  { label: 'spike-day-160', tMaxC: spike160.tMaxC, relativeHumidityPct: spike160.relativeHumidityPct },
  { label: 'spike-day-143', tMaxC: spike143.tMaxC, relativeHumidityPct: spike143.relativeHumidityPct },
  { label: 'no-spike-day-160', tMaxC: base160TMax, relativeHumidityPct: spike160.relativeHumidityPct },
];
out.livestockHeatBands = herdInputs.map((input) => ({
  ...input,
  heatIntakeFactor: heatIntakeFactor({
    tMaxC: input.tMaxC,
    ...(input.relativeHumidityPct === undefined ? {} : { relativeHumidityPct: input.relativeHumidityPct }),
  }),
}));

const species = ['dairy_cow', 'layer', 'feedlot', 'swine'];
out.herdHeatAndMitigation = species.map((speciesId) => ({
  speciesId,
  baseline: heatFactorForHerd({ speciesId, tMaxC: spike160.tMaxC, relativeHumidityPct: spike160.relativeHumidityPct }),
  barn: heatFactorForHerd({ speciesId, tMaxC: spike160.tMaxC, relativeHumidityPct: spike160.relativeHumidityPct, shelterKind: 'barn' }),
  airflow12h: heatFactorForHerd({ speciesId, tMaxC: spike160.tMaxC, relativeHumidityPct: spike160.relativeHumidityPct, airflowHours: 12 }),
  noWater: heatFactorForHerd({ speciesId, tMaxC: spike160.tMaxC, relativeHumidityPct: spike160.relativeHumidityPct, waterAvailable: false }),
}));

// Worker injury-risk projection: does the published risk read include heat?
const run = await createRun({ seed });
const session = createSession(run);
// Hire one worker at morning so the injury-risk readout has a subject.
const hired = await invokeTool(session, 'hire_worker', { role: 'operator' });
out.hireWorker = {
  code: hired.code,
  workerId: (hired.data as any)?.workerId ?? (hired.data as any)?.worker?.id ?? null,
};
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { ...session.run.state.clock, yearIndex: 0, day: 160, phase: 'night', ticks: (160 - 1) * 4 + 3 },
  },
};
const safety = await invokeTool(session, 'get_safety_status');
const safetyData = safety.data as any;
out.safetyStatusOnSpikeDay = {
  code: safety.code,
  heatFactor: safetyData?.heatFactor,
  strainExposure: safetyData?.strainExposure?.map((row: any) => ({
    workerId: row.workerId,
    temperatureC: row.temperatureC,
    heatFactor: row.heatFactor,
  })),
};

const workers = session.run.state.labour?.workers ?? [];
out.injuryRiskProjection = workers.slice(0, 2).map((worker) => ({
  workerId: worker.id,
  shiftHours: worker.shiftHours,
  publishedWithoutHeat: injuryRiskFor(session.run.state, worker, worker.shiftHours),
  withSpikeHeat: injuryRiskFor(session.run.state, worker, worker.shiftHours, heatInjuryFactor(spike160.tMaxC)),
}));

const performance = await invokeTool(session, 'get_worker_performance', {
  workerId: workers[0]?.id ?? 'none',
});
out.laborPerformanceTool = {
  code: performance.code,
  injuryRiskPct: (performance.data as any)?.injuryRiskPct,
  injuryRiskSettlementInput: (performance.data as any)?.injuryRiskSettlementInput,
};

// Alerts present on the spike day: any worker heat/safety alert?
const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as any;
out.alertsOnSpikeDay = (obsData.alerts ?? [])
  .filter((a: any) => /heat|safety|injur|worker/i.test(`${a.id} ${a.message}`))
  .map((a: any) => ({ id: a.id, severity: a.severity, message: a.message }));

console.log(JSON.stringify(out, null, 2));
