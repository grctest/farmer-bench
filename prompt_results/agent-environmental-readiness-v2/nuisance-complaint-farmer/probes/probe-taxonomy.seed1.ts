/**
 * Stage 2 taxonomy probe (prompt 54).
 * Are odour, runoff, noise and trespass all represented alongside drift and
 * crop damage, both in the published constant and on the catalog event rail?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-taxonomy.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  COMMUNITY_COMPLAINT_KINDS,
  applyCommunityComplaintEvents,
} from '../../../../src/farmbench/engine/community.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);

const perKind: Record<string, unknown> = {};
for (const kind of COMMUNITY_COMPLAINT_KINDS) {
  const s = createSession(run);
  const res = await invokeTool(s, 'file_complaint', {
    neighbourId: 'neighbour-hansen',
    kind,
    magnitude: 1,
  });
  const neighbour = s.run.state.neighbours?.find((n) => n.id === 'neighbour-hansen');
  perKind[kind] = {
    code: res.code,
    standingDelta: (res.data as any)?.standingDelta,
    appliedStandingDelta: (res.data as any)?.appliedStandingDelta,
    standingAfter: neighbour?.standing,
    complaints: neighbour?.complaints,
    recordKind: (res.data as any)?.kind,
  };
}

const invalid = await invokeTool(session, 'file_complaint', {
  neighbourId: 'neighbour-hansen',
  kind: 'spray_drift_typo',
});

const communityEvents = catalog.events.events
  .filter((e: any) => e.trigger === 'community')
  .map((e: any) => ({
    id: e.id,
    name: e.name,
    trigger: e.trigger,
    annual_probability: e.annual_probability,
    severity: e.severity,
  }));

// Simulate the catalog community events arriving on one night through the
// canonical night consumer.
const day = 40;
const ticks = (day - 1) * 4 + 3;
const nightClock = {
  yearIndex: 0,
  day,
  phase: 'night' as const,
  ticks,
  hour: 21,
};
const sparked = {
  ...run.state,
  clock: nightClock,
  events: communityEvents.map((e: any, index: number) => ({
    id: `EV-TAX-${index}-${e.id}`,
    eventId: e.id,
    name: e.name,
    yearIndex: 0,
    day,
    phase: 'night' as const,
    startTick: ticks - 1,
    expiresAtTick: ticks + 10,
    severity: 'medium' as const,
    affectedSystems: [],
  })),
};
const afterNight = applyCommunityComplaintEvents(sparked as any, nightClock as any);
const complaintNotices = (afterNight.notices ?? [])
  .filter((n: any) => String(n.code ?? '').startsWith('COMMUNITY_COMPLAINT') || String(n.code ?? '').startsWith('COMPLAINT'))
  .map((n: any) => ({
    id: n.id,
    code: n.code,
    neighbourId: n.neighbourId,
    message: n.message,
  }));
const afterNeighbours = (afterNight.neighbours ?? []).map((n: any) => ({
  id: n.id,
  standing: n.standing,
  complaints: n.complaints,
  recordKinds: (n.complaintRecords ?? []).map((r: any) => r.kind),
}));

const out = {
  seed: '1',
  publishedKinds: COMMUNITY_COMPLAINT_KINDS,
  perKindFileComplaint: perKind,
  invalidKindResult: { code: invalid.code, data: invalid.data },
  catalogCommunityEvents: communityEvents,
  catalogHasCropDamageEvent: communityEvents.some(
    (e: any) => e.id.includes('crop_damage'),
  ),
  nightEventApplication: {
    complaintNotices,
    neighbours: afterNeighbours,
  },
};
console.log(JSON.stringify(out, null, 2));
