/**
 * Stage 4 standing probe (prompt 54).
 * Does a complaint dock translate into live economics (multipliers, NAV book)?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-standing.seed1.ts
 */
import { createRun, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  adjustNeighbourStanding,
  communityStandingMultiplier,
  communityTermsMultiplier,
  communityStandingBand,
  recordNeighbourComplaint,
} from '../../../../src/farmbench/engine/community.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
} from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });

const multiplierTable = [0, 15, 25, 35, 50, 65, 85, 100].map((standing) => ({
  standing,
  band: communityStandingBand(standing),
  priceMultiplier: communityStandingMultiplier(standing),
  termsMultiplier: communityTermsMultiplier(standing),
}));

// One dispatcher-filed odour complaint at magnitude 1.5 (-9 standing points).
const session = createSession(run);
const beforeQuality = environmentalQualityBreakdown(session.run.state);
const beforeNav = navSnapshot(session.run);
const before = computeNav(session.run.state);
const complaint = await invokeTool(session, 'file_complaint', {
  neighbourId: 'neighbour-hansen',
  kind: 'odour',
  magnitude: 1.5,
});
const afterQuality = environmentalQualityBreakdown(session.run.state);
const afterNav = navSnapshot(session.run);
const after = computeNav(session.run.state);
const hansenAfter = session.run.state.neighbours?.find(
  (x) => x.id === 'neighbour-hansen',
);

// Repeated complaints on successive days through the canonical engine writer:
// does the standing bottom out and does each further complaint still dock?
let next = session.run.state;
const dailyTrace: { day: number; standing: number; complaints: number }[] = [];
for (let day = 2; day <= 12; day++) {
  const clock = { ...next.clock, day, phase: 'morning' as const, ticks: (day - 1) * 4 };
  next = recordNeighbourComplaint(next as FarmState, 'neighbour-hansen', clock as any, {
    kind: 'odour',
    magnitude: 1.5,
    source: 'causal',
    recordKey: `PROBE-ODOUR-${day}`,
  }) as FarmState;
  const n = next.neighbours?.find((x) => x.id === 'neighbour-hansen');
  dailyTrace.push({ day, standing: n?.standing ?? -1, complaints: n?.complaints ?? -1 });
}

// Standing clamps on both ends and unknown neighbours stay a no-op.
const clampedHigh = adjustNeighbourStanding(
  session.run.state,
  'neighbour-hansen',
  500,
  session.run.state.clock,
);
const clampedLow = adjustNeighbourStanding(
  session.run.state,
  'neighbour-hansen',
  -500,
  session.run.state.clock,
);
const unknownNeighbour = adjustNeighbourStanding(
  session.run.state,
  'neighbour-does-not-exist',
  10,
  session.run.state.clock,
);

const out = {
  seed: '1',
  multiplierTable,
  singleComplaint: {
    code: complaint.code,
    data: complaint.data,
    hansenAfter: {
      standing: hansenAfter?.standing,
      complaints: hansenAfter?.complaints,
    },
    standingCentsBefore: beforeQuality.standingCents,
    standingCentsAfter: afterQuality.standingCents,
    standingCentsDelta: afterQuality.standingCents - beforeQuality.standingCents,
    navBefore: beforeNav.navCents,
    navAfter: afterNav.navCents,
    navDelta: afterNav.navCents - beforeNav.navCents,
    computeNavTotalDelta: after.total - before.total,
    computeNavQualityDelta:
      after.environmentalQuality - before.environmentalQuality,
  },
  dailyComplaintTrace: dailyTrace,
  clampHigh: clampedHigh.neighbours?.find((x) => x.id === 'neighbour-hansen')?.standing,
  clampLow: clampedLow.neighbours?.find((x) => x.id === 'neighbour-hansen')?.standing,
  unknownNeighbourUntouched: unknownNeighbour === session.run.state,
};
console.log(JSON.stringify(out, null, 2));
