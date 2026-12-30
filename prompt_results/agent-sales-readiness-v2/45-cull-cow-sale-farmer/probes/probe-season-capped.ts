/**
 * Fixed-seed (seed 1) capped season probe for the cull-sale lens: 15 real
 * Night ticks (not 365 — the audit budget forbids a full-year tick loop),
 * then a NAV snapshot. Records the 365-day gap, not a successful year.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/probes/probe-season-capped.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

type Session = ReturnType<typeof createSession>;
const stateOf = (s: Session) => s.run.state as any;
const nightTick = (s: Session, day: number) => {
  s.run = { ...s.run, state: { ...s.run.state, clock: clockAtTick((day - 1) * 4 + 3) } } as any;
  s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, { validate: false });
};

const run = await createRun({ seed: '1' });
const s = createSession(run);
s.run = {
  ...s.run,
  state: {
    ...s.run.state,
    livestock: [
      ...s.run.state.livestock,
      {
        id: 'H-CULL', speciesId: 'dairy_cow', head: 4, valueCents: 280000,
        feedReserveKg: 0, feedReserveValueCents: 0, waterReserveL: 0,
        healthPct: 100, productUnits: 0, manureKg: 0, daysSinceBirth: 400,
        avgWeightKg: 650, conditionScore: 3, scc: 900, lactationDay: 120,
      },
    ],
  },
} as any;

const cash0 = accountBalanceCents(stateOf(s).ledger, 'cash');
const nav0 = computeNav(stateOf(s));
for (let day = 1; day <= 15; day += 1) nightTick(s, day);
console.log('capped season: 15 Night ticks, clock day', stateOf(s).clock.day);
console.log('cash delta over 15 days (no sale):', accountBalanceCents(stateOf(s).ledger, 'cash') - cash0);
console.log('NAV before:', JSON.stringify(nav0).slice(0, 300));
console.log('NAV after:', JSON.stringify(computeNav(stateOf(s))).slice(0, 300));
console.log('gap: full 365-day season NOT run');
