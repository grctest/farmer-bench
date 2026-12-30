/**
 * Fixed-seed stress probe (seed 1) for the hive-water-stress lens.
 * Runs an identical hot/dry nectar-season window with a watered and an
 * unwatered colony and reports the nectar and health divergence, plus the
 * tick-level stress math.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/probes/probe-stress.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createApiarySystem } from '../../../../src/farmbench/engine/bees.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();
const baseRun = await createRun({ seed: '1', catalog });
const apiary = createApiarySystem(catalog.apiary);

function withDrought(state: any, startDay: number, days: number): any {
  if (days <= 0) return state;
  const startTick = (startDay - 1) * 4;
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-DROUGHT-MEDIUM',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: 0,
        day: startDay,
        phase: 'morning',
        startTick,
        expiresAtTick: startTick + days * 4,
        severity: 'medium',
        affectedSystems: ['apiary', 'agronomy'],
      },
    ],
  };
}

async function runWindow(watered: boolean, droughtDays: number, ticks: number) {
  const session = createSession(baseRun);
  await invokeTool(session, 'manage_bees', { action: 'establish' });
  let state = session.run.state;
  state = {
    ...state,
    clock: { ...state.clock, day: 100, phase: 'morning', ticks: 99 * 4 },
  };
  state = withDrought(state, 100, droughtDays);
  let workingSession = createSession({ ...baseRun, state });
  if (watered) {
    const res = await invokeTool(workingSession, 'manage_bees', {
      action: 'water',
      colonyId: 'B-001',
      quantityL: 300,
      actionId: 'stress-pre',
    });
    if (res.code !== 'OK') throw new Error(`water failed: ${res.code}`);
    state = workingSession.run.state;
  }
  const trace: unknown[] = [];
  for (let i = 0; i < ticks; i++) {
    state = runTick(
      state,
      [apiary],
      { seed: '1', catalog },
      undefined,
      { validate: false },
    );
    if (i < 6 || i === ticks - 1) {
      const c = state.apiary[0];
      trace.push({
        tick: i + 1,
        day: state.clock.day,
        phase: state.clock.phase,
        waterL: c.colony.waterL,
        healthPct: c.colony.healthPct,
        honeyKg: c.colony.honeyKg,
        forageDearthTicks: c.forageDearthTicks,
      });
    }
  }
  const c = state.apiary[0];
  return {
    watered,
    droughtDays,
    ticks,
    final: {
      healthPct: c.colony.healthPct,
      population: c.colony.population,
      honeyKg: c.colony.honeyKg,
      waterL: c.colony.waterL,
      forageDearthTicks: c.forageDearthTicks,
      forageDearth: (c.forageDearthTicks ?? 0) > 28,
    },
    trace,
  };
}

const out: Record<string, unknown> = { seed: '1' };

// Short 12-tick (3-day) window inside the nectar season under a medium
// drought: isolates the 0.5/tick water stress from the 28-tick dearth grace.
out.stressedDry = await runWindow(false, 30, 12);
out.stressedWatered = await runWindow(true, 30, 12);

// Same 12 ticks without drought: isolates the water factor from the
// drought-driven forage dearth.
out.noDroughtDry = await runWindow(false, 0, 12);
out.noDroughtWatered = await runWindow(true, 0, 12);

// 40-tick (10-day) medium drought window: the dearth grace has expired and
// the cap on health recovery compresses the health gap.
out.tenDayDry = await runWindow(false, 30, 40);
out.tenDayWatered = await runWindow(true, 30, 40);

console.log(JSON.stringify(out, null, 2));
