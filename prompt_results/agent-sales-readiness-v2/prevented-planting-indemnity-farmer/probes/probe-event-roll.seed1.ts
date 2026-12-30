/**
 * Fixed-seed probe: which catalog events fire before the corn final planting day
 * (run day 92) for seed 1, and do any belong to PREVENTED_PLANTING_EVENT_IDS?
 * Run: bun prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer/probes/probe-event-roll.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createEventSystem } from '../../../../src/farmbench/engine/events.ts';
import { PREVENTED_PLANTING_EVENT_IDS } from '../../../../src/farmbench/engine/insurance-engine.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const system = createEventSystem(run.catalog.events);
let state: FarmState = run.state;
const hits: Array<{ day: number; phase: string; eventId: string; eligible: boolean }> = [];
let day = Number(process.argv[2] ?? 92);
for (let d = 1; d <= day; d += 1) {
  for (const phase of ['morning', 'afternoon', 'evening', 'night'] as const) {
    const idx = { morning: 0, afternoon: 1, evening: 2, night: 3 }[phase];
    const clock = {
      ...state.clock,
      day: d,
      phase,
      ticks: state.clock.yearIndex * 1460 + (d - 1) * 4 + idx,
    };
    const before = state.events.length;
    state = system.run({ ...state, clock }, { completedClock: clock, seed: SEED });
    for (const event of state.events.slice(before)) {
      hits.push({
        day: d,
        phase,
        eventId: event.eventId,
        eligible: PREVENTED_PLANTING_EVENT_IDS.includes(event.eventId),
      });
    }
  }
}
console.log(JSON.stringify({ seed: SEED, throughDay: day, events: hits, eligibleCount: hits.filter((h) => h.eligible).length }, null, 2));
