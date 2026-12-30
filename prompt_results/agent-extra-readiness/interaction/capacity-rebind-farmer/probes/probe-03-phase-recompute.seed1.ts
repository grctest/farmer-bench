/**
 * Fixed-seed (seed=1) probe: capacity is recomputed from live state every
 * phase, not captured once at session creation.
 *
 * Walks day 1 Morning -> Afternoon -> Evening -> Night and reads
 * get_action_capacity after each transition, changing the fleet mid-day.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-03-phase-recompute.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

function readCapacity(envelope: Awaited<ReturnType<typeof invokeTool>>) {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    phase: data.phase,
    crew: data.crew,
    machines: data.machines,
    crewHours: data.crewHours,
    schedulableCrew: data.schedulableCrew,
    schedulableMachines: data.schedulableMachines,
    overheadReserveHours: data.overheadReserveHours,
  };
}

const readings: Array<Record<string, unknown>> = [];
readings.push({
  step: 'morning-baseline',
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

readings.push({
  step: 'morning-after-hire',
  hireCode: (
    await invokeTool(session, 'hire_worker', { role: 'operator', index: 0 })
  ).code,
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

await invokeTool(session, 'end_phase', {});
readings.push({
  step: 'afternoon-after-transition',
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

readings.push({
  step: 'afternoon-after-subsoiler-buy',
  buyCode: (
    await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    })
  ).code,
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

await invokeTool(session, 'end_phase', {});
readings.push({
  step: 'evening',
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

await invokeTool(session, 'end_phase', {});
readings.push({
  step: 'night-layup-reflection',
  clockPhase: session.run.state.clock.phase,
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

await invokeTool(session, 'end_day', {});
readings.push({
  step: 'day2-morning-after-reflection',
  clockPhase: session.run.state.clock.phase,
  ...readCapacity(await invokeTool(session, 'get_action_capacity', {})),
});

console.log(
  JSON.stringify(
    {
      seed,
      clock: session.run.state.clock,
      readings,
    },
    null,
    2,
  ),
);
