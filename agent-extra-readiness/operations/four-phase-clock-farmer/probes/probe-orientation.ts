/**
 * Four-phase-clock farmer — probe A: orientation, constants, short tick trace.
 * Run from repo root:
 *   export PATH="/workspace/.tools:$PATH"
 *   export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-01
 *   bun agent-extra-readiness/operations/four-phase-clock-farmer/probes/probe-orientation.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../../../../src/farmbench/core/calendar.ts';
import {
  PHASES,
  PHASE_WINDOWS,
  phaseWindow,
  isInteractivePhase,
  clockAtTick,
  advancePhase,
  initialClock,
} from '../../../../src/farmbench/engine/clock.ts';
import {
  CANONICAL_SYSTEM_ORDER,
  assertSameSystemSet,
} from '../../../../src/farmbench/engine/tick.ts';
import { standardSystemNames } from '../../../../src/farmbench/engine/systems.ts';
import { MAX_END_DAY_TRANSITIONS } from '../../../../src/farmbench/runner/phase-controller.ts';

const out: Record<string, unknown> = { seed: '1' };

out.constants = {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
  product_matches_1460: DAYS_PER_CROP_YEAR * PHASES_PER_DAY === 1460,
  PHASES,
  MAX_END_DAY_TRANSITIONS,
  CANONICAL_SYSTEM_ORDER,
  phaseWindows: PHASE_WINDOWS,
  night_is_noninteractive: isInteractivePhase('night') === false,
  phaseWindow_evening: phaseWindow('evening'),
  clockAtTick_1460: clockAtTick(1460),
  advancePhase_from_initial: advancePhase(initialClock()),
};

const run = await createRun({ seed: '1' });
const session: ToolSession = createSession(run);
const reflecting = () => session.reflectionPhase === true;

const obsRes = await invokeTool(session, 'get_observation', {});
const obs = obsRes.ok ? (obsRes.data as Record<string, any>) : {};
out.orientation = {
  observation_ok: obsRes.ok,
  observation_keys: Object.keys(obs),
  has_tick: Object.hasOwn(obs, 'tick'),
  tick: obs.tick,
  day: obs.day,
  phase: obs.phase,
  yearIndex: obs.yearIndex,
  date: obs.date,
  has_ticks_per_crop_year_field: Object.keys(obs).some((k) =>
    /tick.*year|year.*tick|progress|horizon/i.test(k),
  ),
  clock_related_tools: TOOL_REGISTRY.map((t) => t.name).filter((n) =>
    /clock|tick|phase|time|sleep|reflect|day/i.test(n),
  ),
  expected_systems_from_session: session.expectedSystems,
  standard_system_names: standardSystemNames(),
  canonical_order_matches_session:
    JSON.stringify(CANONICAL_SYSTEM_ORDER.filter((n) => n !== 'clock' && n !== 'scoring' && n !== 'observation')) ===
    JSON.stringify(session.expectedSystems),
};

function assertSetNoop(): string {
  try {
    assertSameSystemSet([], session.expectedSystems);
    return 'no-error';
  } catch (e) {
    return (e as Error).message.slice(0, 90);
  }
}
out.orientation.assert_same_system_set_empty = assertSetNoop();

const trace: Array<{ tick: number; day: number; phase: string }> = [];
const snap = () => ({
  tick: session.run.state.clock.ticks,
  day: session.run.state.clock.day,
  phase: session.run.state.clock.phase,
});
trace.push(snap());
for (let i = 0; i < 14; i += 1) {
  const name = reflecting() ? 'end_day' : 'end_phase';
  const r = await invokeTool(session, name, {});
  if (!r.ok) {
    trace.push({ tick: -1, day: -1, phase: `${name}:${r.code}` });
    break;
  }
  trace.push(snap());
}
out.short_trace = {
  trace,
  phase_sequence: trace.map((t) => t.phase).join('>'),
  tick_increments: trace.slice(1).map((t, i) => t.tick - trace[i].tick),
};

let rounds = 0;
const beforeRounds = session.roundsUsed;
for (let i = 0; i < 9; i += 1) {
  const r = await invokeTool(session, 'get_observation', {});
  rounds += 1;
  if (r.phaseClosed !== undefined) {
    out.round_budget = {
      closed_after_reads: rounds,
      reason: r.phaseClosed.reason,
      phase: r.phaseClosed.phase,
      nextPhase: r.phaseClosed.nextPhase,
      roundsUsedBefore: beforeRounds,
      maxRoundsForMorning: PHASE_WINDOWS.morning.maxRounds,
    };
    break;
  }
}
if (out.round_budget === undefined) {
  out.round_budget = { note: 'no phase closure within 9 read-only rounds', rounds };
}

console.log(JSON.stringify(out, null, 2));
