/**
 * Fixed-seed dispatcher probe (seed 2), stage 5 (profit): does a wet spell
 * (days 76-87: 57.4 mm on day 79 and 39.4 mm on day 83) show a real
 * work-window and value cost versus an open outlet?
 *
 * Seed 2 is used because seed 1 is a dry year (largest storm 11 mm, total
 * 202 mm) and cannot produce a wet-spell gate; seed 2 is a fixed, shared seed.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-profit.seed2.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const seed = '2';
const out: Record<string, unknown> = { seed };
type Mode = 'free' | 'controlled' | 'blocked';

async function walk(mode: Mode) {
  const nav = (state: any) => {
    const breakdown = computeNav(state);
    return {
      total: breakdown.total,
      fieldTileNavCents: breakdown.fieldTileNavCents ?? null,
    };
  };
  const run = await createRun({ seed });
  let session = createSession(run);
  const fieldId = session.run.state.fields[0]?.id ?? '';
  const navOpen = nav(session.run.state);
  await invokeTool(session, 'install_tile', { fieldId });
  const navTile = nav(session.run.state);
  if (mode === 'controlled') {
    await invokeTool(session, 'manage_water_ops', {
      action: 'outlet',
      fieldId,
      mode: 'controlled',
    });
  }
  if (mode === 'blocked') {
    await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
  }
  const navManaged = nav(session.run.state);

  const state = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day: 76,
      phase: 'morning' as const,
      ticks: 75 * 4,
    },
  };
  session = createSession({ ...session.run, state });
  const days: Array<Record<string, unknown>> = [];
  for (let targetDay = 76; targetDay <= 87; targetDay += 1) {
    for (let phase = 0; phase < 3; phase += 1) {
      let result = await invokeTool(session, 'end_phase');
      if (
        result.code === 'PHASE_NOT_ALLOWED' &&
        (result.data as any)?.phase === 'reflection'
      ) {
        result = await invokeTool(session, 'end_day');
      }
    }
    // The third end_phase crossed midnight into the next morning.
    const field = session.run.state.fields[0];
    days.push({
      simulatedDay: targetDay,
      waterMm: Number(field?.soil.waterMm.toFixed(2)),
      trafficable: (field as any)?.trafficable ?? null,
      wfps: Number(
        ((field?.soil.waterMm ?? 0) /
          ((field?.soil.saturation ?? 1) * 1000)).toFixed(3),
      ),
    });
  }
  const closedDays = days.filter((row) => row['trafficable'] !== true).length;
  const maxWater = Math.max(...days.map((row) => Number(row['waterMm'])));
  const maxWfps = Math.max(...days.map((row) => Number(row['wfps'])));
  return {
    mode,
    navCents: { open: navOpen, tiled: navTile, managed: navManaged },
    closedDays,
    maxWater,
    maxWfps,
    days,
  };
}

out.free = await walk('free');
out.controlled = await walk('controlled');
out.blocked = await walk('blocked');

console.log(JSON.stringify(out, null, 2));