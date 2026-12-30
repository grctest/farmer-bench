/**
 * Fixed-seed dispatcher probe for the agritourism season-revenue lens.
 * Drives the real tool dispatcher on a real createRun state whose clock is
 * positioned in-season with clockAtTick (no 365-day tick loop).
 */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { clockAtTick } from '/workspace/farmer-bench/src/farmbench/engine/clock.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { averageCommunityStanding } from '/workspace/farmer-bench/src/farmbench/engine/community.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';

const SEED = process.env['SEED'] ?? '1';

function atDay(state: FarmState, day: number, phase = 0): FarmState {
  const tick = (day - 1) * 4 + phase;
  return { ...state, clock: clockAtTick(tick) };
}

function snap(state: FarmState) {
  return {
    cashCents: state.finance.cashCents,
    navCents: computeNav(state).total,
    standing: averageCommunityStanding(state),
    events: state.extendedSystems?.diversified?.events?.length ?? 0,
    ancillary: state.extendedSystems?.ancillary ?? null,
  };
}

function ledgerTail(state: FarmState, n = 4) {
  return state.ledger.postings.slice(-n).map((e) => ({
    memo: e.memo,
    onceKey: e.onceKey ?? null,
    postings: e.entries.map((p) => `${p.accountId}:${p.direction}:${p.amountCents}`),
  }));
}

const base = await createRun({ seed: SEED });
// Day 20: out of season for every offering (earliest opens day 90).
const winterRun = { ...base, state: atDay(base.state, 20) };
const winterSession = createSession(winterRun);
const winter = await invokeTool(winterSession, 'offer_agritourism', {
  offeringId: 'farm_tours',
  heads: 10,
});
console.log('OUT_OF_SEASON', winter.code, JSON.stringify(winter.data));

// Day 200, morning: in season for u_pick (150-280) and harvest_dinner (220-320 is out).
const summerRun = { ...base, state: atDay(base.state, 200) };
const session = createSession(summerRun);

// 21 heads without a non-crop policy must be refused.
const noPolicy = await invokeTool(session, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 21,
});
console.log('21_HEADS_NO_POLICY', noPolicy.code, JSON.stringify(noPolicy.data));

// Enroll a non-crop policy on the barn (resale 2.5M cents) covering 60 heads.
const enroll = await invokeTool(session, 'enroll_non_crop_policy', {
  policyId: 'barn',
  sumInsuredCents: 1_500_000,
  renewalDay: 365,
});
console.log('ENROLL', enroll.code, JSON.stringify(enroll.data ?? {}).slice(0, 300));

// Now host 60 heads on the same session.
const before = snap(session.run.state);
const hosted = await invokeTool(session, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 60,
});
const after = snap(session.run.state);
console.log('HOST_60', hosted.code, JSON.stringify(hosted.data));
console.log('SNAP_BEFORE', JSON.stringify(before));
console.log('SNAP_AFTER', JSON.stringify(after));
console.log('LEDGER', JSON.stringify(ledgerTail(session.run.state)));

// Same day, same phase: a repeat call with a benign headcount.
const repeat = await invokeTool(session, 'offer_agritourism', {
  offeringId: 'u_pick',
  heads: 4,
  pricePerHeadCents: 999999,
});
console.log('REPEAT', repeat.code, JSON.stringify(repeat.data));
console.log('SNAP_AFTER_REPEAT', JSON.stringify(snap(session.run.state)));

// Status surface: does it disclose the policy gate and phase cap?
const status = await invokeTool(session, 'get_enterprise_status', {});
const d = status.data as Record<string, unknown>;
console.log('STATUS_KEYS', JSON.stringify(Object.keys(d ?? {})));
const offerings = d?.['offerings'] as Record<string, Record<string, unknown>>;
console.log('STATUS_OFFERING_U_PICK', JSON.stringify(offerings?.['u_pick']));
const events = (d?.['diversified'] as Record<string, unknown>)?.['events'] as unknown[];
console.log('STATUS_EVENTS', JSON.stringify(events));

// Second offering session on the same phase hit the cap: revenue truncated.
const before2 = snap(session.run.state);
const tour = await invokeTool(session, 'offer_agritourism', {
  offeringId: 'farm_tours',
  heads: 5,
});
console.log('TOUR_AFTER_CAP', tour.code, JSON.stringify(tour.data));
console.log('SNAP_AFTER_TOUR', JSON.stringify(snap(session.run.state)), 'was', JSON.stringify(before2));
