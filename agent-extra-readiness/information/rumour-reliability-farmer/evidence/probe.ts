import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY, availableToolsForState } from '/workspace/farmer-bench/src/farmbench/tools/registry.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import {
  seededBriefingRumours,
  RUMOUR_RELIABILITY,
  rumourReliability,
  rumourTruthRate,
  rumourItem,
  knowledgeFlagReduction,
  adjustedRiskRate,
  FARM_EVENT_OFFERS,
  farmEventOffer,
  BRIEFING_RUMOUR_TAGS,
} from '/workspace/farmer-bench/src/farmbench/engine/info-network.ts';

const out: Record<string, unknown> = {};

// --- A. seeded generation determinism + trust signal ---
const r1a = seededBriefingRumours('1', 0, 1);
const r1b = seededBriefingRumours('1', 0, 1);
const r2 = seededBriefingRumours('2', 0, 1);
out.generation = {
  count: r1a.length,
  tags: r1a.map((r) => r.tag),
  tagsMatchPublished: JSON.stringify(r1a.map((r) => r.tag)) === JSON.stringify(BRIEFING_RUMOUR_TAGS),
  deterministicSeed1: JSON.stringify(r1a) === JSON.stringify(r1b),
  differsWithSeed2: JSON.stringify(r1a) !== JSON.stringify(r2),
  sample: r1a.slice(0, 2),
  allStateChangeFalse: r1a.every((r) => r.stateChange === false),
};
out.trustSignal = {
  RUMOUR_RELIABILITY,
  fullDrawConfidenceEqualsBand: BRIEFING_RUMOUR_TAGS.map((tag) => ({
    tag,
    band: rumourReliability(tag),
    atSeedRumour1: rumourItem(tag, 1, 1, 1).confidence,
    atSeedRumourHalf: rumourItem(tag, 0.5, 1, 1).confidence,
  })),
  rumourTruthRateClamps: {
    neg: rumourTruthRate(-5),
    hi: rumourTruthRate(5),
    mid: rumourTruthRate(0.37),
  },
};

// --- B. tool exposure / orientation ---
const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = TOOL_REGISTRY.map((t) => t.name);
const infoToolNames = ['get_observation', 'get_advice', 'get_info_network', 'attend_event', 'subscribe', 'manage_info', 'get_info_value'];
out.exposure = {
  registered: Object.fromEntries(infoToolNames.map((n) => [n, names.includes(n)])),
  morningAvailable: Object.fromEntries(
    infoToolNames.map((n) => [n, availableToolsForState(run.state, 'morning').some((t) => t.name === n)]),
  ),
};
const toolsWithRumourArg = TOOL_REGISTRY.filter((t) => {
  const props = (t.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties;
  return props && Object.keys(props).some((k) => /rumour/i.test(k));
}).map((t) => t.name);
out.rumourAsToolInput = { toolsWithRumourArg };

const obs = await invokeTool(session, 'get_observation', {});
const obsData = (obs.ok ? obs.data : {}) as Record<string, unknown>;
const rawObs = buildObservation(run.state, {});
out.observation = {
  ok: obs.ok,
  toolRumourCount: Array.isArray(obsData.rumours) ? (obsData.rumours as unknown[]).length : null,
  toolRumourKeys: Array.isArray(obsData.rumours) && obsData.rumours.length
    ? Object.keys(obsData.rumours[0] as object).sort()
    : [],
  buildObservationHasRumours: 'rumours' in (rawObs as object),
  buildObservationHasKnowledgeFlags: 'knowledgeFlags' in (rawObs as object),
  buildObservationKeyCount: Object.keys(rawObs as object).length,
};

// --- C. event attendance + live flag state mutation ---
const beforeFlags = ((run.state.extendedSystems?.infoNetwork as { knowledgeFlags?: string[] } | undefined)?.knowledgeFlags ?? []);
const beforeCash = run.state.finance.cashCents;
const eventId = 'grain_rescue_training';
const offer = farmEventOffer(eventId);
const attend1 = await invokeTool(session, 'attend_event', { eventId });
const afterFlags = ((session.run.state.extendedSystems?.infoNetwork as { knowledgeFlags?: string[] } | undefined)?.knowledgeFlags ?? []);
const attend2 = await invokeTool(session, 'attend_event', { eventId });
out.eventAttendance = {
  offer,
  firstResult: { ok: attend1.ok, code: attend1.ok ? 'OK' : attend1.code, data: attend1.data },
  flagsBefore: beforeFlags,
  flagsAfter: afterFlags,
  cashBefore: beforeCash,
  cashAfter: session.run.state.finance.cashCents,
  cashDelta: session.run.state.finance.cashCents - beforeCash,
  secondResult: { ok: attend2.ok, code: attend2.ok ? 'OK' : attend2.code },
  flagReduction: knowledgeFlagReduction(offer.flagId ?? ''),
  adjustedRiskRateBase02: adjustedRiskRate(0.2, [offer.flagId ?? '']),
  adjustedRiskRateNoFlag: adjustedRiskRate(0.2, []),
};

// get_info_network echoes flags (read-only) — confirm it is an echo, not a decision input
const infoNet = await invokeTool(session, 'get_info_network', {});
out.infoNetworkEcho = {
  ok: infoNet.ok,
  flagsEchoed: (infoNet.data as { knowledgeFlags?: string[] } | undefined)?.knowledgeFlags ?? null,
};

// --- D/E. full 365-day no-op year through the dispatcher ---
const session2 = createSession(await createRun({ seed: '1' }));
let ticks = 0;
let firstFailure: unknown = null;
const t0 = Date.now();
while (ticks < 1460) {
  const tool = (session2 as unknown as { reflectionPhase?: boolean }).reflectionPhase ? 'end_day' : 'end_phase';
  const res = await invokeTool(session2, tool, {});
  if (!res.ok) {
    firstFailure = { tick: ticks, tool, code: res.ok ? null : res.code, data: res.data };
    break;
  }
  ticks += 1;
}
const s2 = session2.run.state;
const obsAfter = await invokeTool(session2, 'get_observation', {});
const obsAfterData = (obsAfter.ok ? obsAfter.data : {}) as Record<string, unknown>;
out.season = {
  ticks,
  firstFailure,
  elapsedMs: Date.now() - t0,
  finalClock: s2.clock,
  navCents: s2.finance.cashCents,
  finalFlags: (s2.extendedSystems?.infoNetwork as { knowledgeFlags?: string[] } | undefined)?.knowledgeFlags ?? [],
  observationAfterOk: obsAfter.ok,
  rumoursStillDelivered: Array.isArray(obsAfterData.rumours) ? (obsAfterData.rumours as unknown[]).length : null,
};

console.log(JSON.stringify(out, null, 2));
