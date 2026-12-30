/**
 * Fixed-seed dispatcher probe for equilibrium aeration (prompt 52):
 * does daily weather move grain moisture toward equilibrium through the public
 * `manage_storage action=aerate` surface?
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-aeration-equilibrium.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import { aerationEquilibriumMoisturePct } from '../../../../src/farmbench/engine/drying.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const baseRun = await createRun({ seed });
const baseState: FarmState = baseRun.state;

function stateWithWetLot(
  state: FarmState,
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night',
  moisturePct: number,
): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day, phase, ticks: (day - 1) * 4 + 1 },
    structures: [
      ...state.structures,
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
          storedDay: day,
          storageLossPct: 0,
        },
      },
    ],
  };
}

async function aerateOn(day: number, phase: 'morning' | 'afternoon' | 'evening' | 'night', moisturePct = 20) {
  const state = stateWithWetLot(baseState, day, phase, moisturePct);
  const session = createSession({ ...baseRun, state });
  const w = weatherForRunDay({ seed, yearIndex: 0, day });
  const statusBefore = await invokeTool(session, 'get_storage_status', { lotId: 'LOT-WET' });
  const cashBefore = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'manage_storage', {
    action: 'aerate',
    lotId: 'LOT-WET',
    airflowHours: 24,
  });
  const afterState = session.run.state;
  const lotAfter = afterState.inventory.find((l) => l.id === 'LOT-WET');
  const statusAfter = await invokeTool(session, 'get_storage_status', { lotId: 'LOT-WET' });
  const second = await invokeTool(session, 'manage_storage', {
    action: 'aerate',
    lotId: 'LOT-WET',
    airflowHours: 12,
  });
  return {
    day,
    phase,
    weather: { tMinC: w.tMinC, tMaxC: w.tMaxC, relativeHumidityPct: w.relativeHumidityPct },
    equilibriumModel: Math.round(
      aerationEquilibriumMoisturePct((w.tMinC + w.tMaxC) / 2, w.relativeHumidityPct) * 100,
    ) / 100,
    statusBefore: {
      equilibriumMoisturePct: (statusBefore.data as any)?.equilibriumMoisturePct,
      lot: (statusBefore.data as any)?.lots?.[0]?.moisturePct,
    },
    code: result.code,
    data: result.data,
    moistureAfter: lotAfter?.moisturePct,
    gradeAfter: lotAfter?.grade,
    aerationMetadata: {
      lastAerationAir: (lotAfter as any)?.lastAerationAir,
      aerationEquilibriumTargetPct: (lotAfter as any)?.aerationEquilibriumTargetPct,
    },
    cashDeltaCents: afterState.finance.cashCents - cashBefore,
    statusAfter: {
      lotMoisture: (statusAfter.data as any)?.lots?.[0]?.moisturePct,
      aerationEquilibriumTargetPct: (statusAfter.data as any)?.lots?.[0]?.aerationEquilibriumTargetPct,
    },
    secondCallAtCap: { code: second.code, data: second.data },
  };
}

out.dryAirDay143 = await aerateOn(143, 'afternoon');
out.humidAirDay276 = await aerateOn(276, 'afternoon');

// Rewetting risk: a lot already drier than the humid day's equilibrium.
out.rewettingHtmlDay276 = await aerateOn(276, 'afternoon', 12);

// Alert surface: a wet lot on a dry-air day should raise an aeration opportunity.
const alertState = stateWithWetLot(baseState, 143, 'morning', 20);
const alertSession = createSession({ ...baseRun, state: alertState });
const obs = await invokeTool(alertSession, 'get_observation');
const alerts = ((obs.data as any)?.alerts ?? []).filter((a: any) =>
  /aeration/i.test(`${a.id} ${a.message}`),
);
out.aerationAlerts = alerts;

// Day-over-day comparison: aeration benefit is weather-dependent.
const daySamples: Array<Record<string, unknown>> = [];
for (const day of [143, 200, 250, 276]) {
  const r = await aerateOn(day, 'afternoon');
  daySamples.push({
    day,
    rh: r.weather.relativeHumidityPct,
    eq: r.data?.equilibriumMoisturePct,
    moistureAfter: r.moistureAfter,
    mode: r.data?.aerationMode,
    fanCost: r.data?.fanCostCents,
  });
}
out.daySweep = daySamples;

console.log(JSON.stringify(out, null, 2));
