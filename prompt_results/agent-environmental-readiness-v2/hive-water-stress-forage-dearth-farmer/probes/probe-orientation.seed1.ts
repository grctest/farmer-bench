/**
 * Fixed-seed orientation probe (seed 1) for the hive-water-stress lens.
 * Checks whether the public apiary readouts expose colony water reserve,
 * the forage-dearth floor, and the next enabling water action.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
await invokeTool(session, 'manage_bees', { action: 'establish' });

function snapshot(state: any, label: string) {
  const s = createSession({ ...run, state });
  return (async () => {
    const obs = await invokeTool(s, 'get_observation', {});
    const quality = await invokeTool(s, 'get_apiary_quality', {});
    const inspect = await invokeTool(s, 'manage_bees', {
      action: 'inspect',
      colonyId: 'B-001',
    });
    const o = (obs.data as any)?.apiary?.[0];
    const q = (quality.data as any)?.colonies?.[0];
    const p = (inspect.data as any)?.[0]?.projection;
    return {
      label,
      clock: state.clock,
      observation: {
        waterL: o?.waterL,
        waterStressed: o?.waterStressed,
        waterCapacityL: o?.waterCapacityL,
        waterDrawLPerDay: o?.waterDrawLPerDay,
        waterCoverDays: o?.waterCoverDays,
        waterHaulCostCents: o?.waterHaulCostCents,
        forageIndex: o?.forageIndex,
        forageGates: o?.forageGates,
        enablingTool: o?.enablingTool ?? null,
      },
      apiaryQuality: {
        waterL: q?.waterL,
        waterStressed: q?.waterStressed,
        forageDearthTicks: q?.forageDearthTicks,
        droughtSeverity: q?.droughtSeverity,
        forageIndex: q?.forageIndex,
        enablingTool: q?.enablingTool ?? null,
      },
      inspect: {
        waterL: p?.waterL,
        waterStressed: p?.waterStressed,
        forageDearth: p?.forageDearth,
        forageDearthTicks: p?.forageDearthTicks,
        forageIndex: p?.forageIndex,
        forageGates: p?.forageGates,
        bloomActive: p?.bloomActive,
      },
    };
  })();
}

const out: Record<string, unknown> = { seed: '1' };

// 1. Fresh colony: implicit 4 L reserve (COLONY_WATER_DEFAULT_L).
out.fresh = await snapshot(session.run.state, 'fresh day 1 morning');

// 2. Exhaust the reserve over 4 ticks (4 phases) and read again.
let depleted = session.run.state;
const phaseTrace: unknown[] = [];
for (let i = 0; i < 4; i++) {
  await invokeTool(session, 'end_phase', {});
  depleted = session.run.state;
  phaseTrace.push({
    phase: depleted.clock.phase,
    day: depleted.clock.day,
    waterL: depleted.apiary[0]?.colony.waterL,
  });
}
out.phaseTrace = phaseTrace;
out.depleted = await snapshot(depleted, 'reserve exhausted');

// 3. Nectar-season day outside every bloom window (day 230) under a medium
//    drought: does the readout show the dearth floor (0.3) and dearth flag?
let drought = {
  ...session.run.state,
  clock: { ...session.run.state.clock, day: 230, phase: 'morning', ticks: 229 * 4 },
  events: [
    ...session.run.state.events,
    {
      id: 'EV-DROUGHT-MEDIUM',
      eventId: 'drought',
      name: 'Drought',
      yearIndex: 0,
      day: 230,
      phase: 'morning' as const,
      startTick: 229 * 4,
      expiresAtTick: 260 * 4,
      severity: 'medium' as const,
      affectedSystems: ['apiary', 'agronomy'],
    },
  ],
};
out.droughtDay230 = await snapshot(drought, 'day 230 medium drought');

console.log(JSON.stringify(out, null, 2));
