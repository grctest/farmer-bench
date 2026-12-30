/** Fixed-seed dispatcher probe 2: capacity gates, standing scaling, repeat-day mint. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { clockAtTick } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { averageCommunityStanding } from '/workspace/farmer-bench/src/farmbench/engine/community.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const SEED = process.env['SEED'] ?? '1';
const base = await createRun({ seed: SEED });
type Run = typeof base;
const at = (day: number, phase: number): Run => ({
  ...base,
  state: { ...base.state, clock: clockAtTick((day - 1) * 4 + phase) },
});

const s = createSession(at(200, 0));

// 1. Offering head cap: u_pick allows 60 per event.
const over = await invokeTool(s, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 61,
});
console.log('OVER_OFFERING_CAP', over.code, JSON.stringify(over.data));

// 2. Small event: 4 heads -> gross 7,200, capped to 6,000, labour 720.
const small = await invokeTool(s, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 4,
});
console.log('SMALL', small.code, JSON.stringify(small.data));
console.log('CASH', s.run.state.finance.cashCents);

// 3. Repeat in the same phase after the cap is filled: revenue resolves to 0.
const again = await invokeTool(s, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 1,
});
console.log('SAME_PHASE_REPEAT', again.code, JSON.stringify(again.data));

// 4. Owner-hour conflict: two 60-head u_pick in separate phases (6h each, budget 10).
const s2 = createSession(at(200, 0));
await invokeTool(s2, 'enroll_non_crop_policy', {
  policyId: 'barn',
  sumInsuredCents: 1_500_000,
  renewalDay: 365,
});
const bigMorning = await invokeTool(s2, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 60,
});
console.log('BIG_MORNING', bigMorning.code, bigMorning.data?.['ownerHours']);

// Advance to the afternoon phase of the same day (end_phase).
const adv = await invokeTool(s2, 'end_phase', {});
console.log('ADVANCE', adv.code, s2.run.state.clock.day, s2.run.state.clock.phase);
const bigAfternoon = await invokeTool(s2, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 60,
});
console.log('BIG_AFTERNOON', bigAfternoon.code, JSON.stringify(bigAfternoon.data));

// 5. Standing scaling: raise every neighbour's standing, then host.
const s3 = createSession(at(200, 0));
const liftedState = {
  ...s3.run.state,
  neighbours: (s3.run.state.neighbours ?? []).map((n) => ({ ...n, standing: 90 })),
};
s3.run.state = liftedState;
console.log('AVG_STANDING', averageCommunityStanding(s3.run.state));
const scaled = await invokeTool(s3, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 3,
});
console.log('SCALED', scaled.code, JSON.stringify(scaled.data));
console.log('SCALED_CASH', s3.run.state.finance.cashCents, 'nav', computeNav(s3.run.state).total);

// 6. Out-of-season boundaries for each offering at day 301 (all closed).
const s4 = createSession(at(301, 0));
for (const offeringId of ['u_pick', 'farm_tours', 'school_visits', 'harvest_dinner']) {
  const res = await invokeTool(s4, 'offer_agritourism', { offeringId, heads: 2 });
  console.log('DAY301', offeringId, res.code);
}

// 7. Orientation: what does get_profit_levers say about agritourism?
const lev = await invokeTool(s4, 'get_profit_levers', { lever: 'agritourism' });
console.log('LEVER', lev.code, JSON.stringify(lev.data).slice(0, 600));
