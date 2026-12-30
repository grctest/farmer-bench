/**
 * Fixed-seed (seed 1) capped season probe for the young-stock lens:
 * 11 real Night ticks (not 365 — the audit budget forbids a full-year loop),
 * tracking weaned-head NAV and cash. Records the 365-day gap.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer/probes/probe-season-capped.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { weightAtAgeKg } from '../../../../src/farmbench/engine/livestock-growth.ts';

type Session = ReturnType<typeof createSession>;
const nightTick = (s: Session, day: number) => {
  s.run = { ...s.run, state: { ...s.run.state, clock: clockAtTick((day - 1) * 4 + 3) } } as any;
  s.run = endPhase(s.run, s.run.systems, s.run.expectedSystems, { validate: false });
};

const run = await createRun({ seed: '1' });
const s = createSession(run);
const st: any = s.run.state;
const baseHerd = { feedReserveKg: 200, feedReserveValueCents: 2000, waterReserveL: 200, healthPct: 100, productUnits: 0, manureKg: 0 };
const herds = [
  { ...baseHerd, id: 'H-BEEF', speciesId: 'beef_cow_calf', head: 6, valueCents: 900000, daysSinceBirth: 200, avgWeightKg: weightAtAgeKg('beef_cow_calf', 200), weanedHead: 6 },
  { ...baseHerd, id: 'H-SWINE', speciesId: 'swine', head: 10, valueCents: 300000, daysSinceBirth: 30, avgWeightKg: weightAtAgeKg('swine', 30), weanedHead: 10 },
];
s.run = { ...s.run, state: { ...st, livestock: [...st.livestock, ...herds] } } as any;

const nav0 = computeNav(s.run.state as any);
const cash0 = accountBalanceCents((s.run.state as any).ledger, 'cash');
const t0 = Date.now();
for (let day = 2; day <= 12; day += 1) nightTick(s, day);
console.log('11 Night ticks took ms:', Date.now() - t0, 'clock day', (s.run.state as any).clock.day);
const nav1 = computeNav(s.run.state as any);
console.log('cash delta:', accountBalanceCents((s.run.state as any).ledger, 'cash') - cash0);
console.log('nav weanedHeadPremium:', nav0.weanedHeadPremium, '->', nav1.weanedHeadPremium);
console.log('nav livestock:', nav0.livestock, '->', nav1.livestock);
console.log('herds after:', JSON.stringify((s.run.state as any).livestock.filter((h: any) => ['H-BEEF', 'H-SWINE'].includes(h.id)).map((h: any) => ({ id: h.id, head: h.head, weanedHead: h.weanedHead, healthPct: h.healthPct, disease: h.disease?.pathogen ?? null }))));
console.log('gap: full 365-day season NOT run');
