/**
 * Subscription-timeliness farmer — fixed --seed 1 probe through the public tool surface.
 * No live model provider. Run with:
 *   export PATH="/workspace/.tools:$PATH"
 *   export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-04
 *   bun <this file>
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  listTools,
  providerVisibleTools,
  TOOL_REGISTRY,
} from '../../../../src/farmbench/tools/registry.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';

const out: Record<string, unknown> = {};
const SEED = '1';

function cash(session: any): number {
  return session.run.state.finance.cashCents;
}
function dataOf(result: any): any {
  return result.data ?? {};
}

// ---- 1. Tool exposure / registration ----
const names = listTools().map((t: any) => t.name);
const infoNames = [
  'subscribe',
  'get_subscriptions',
  'get_info_network',
  'get_advice',
  'scout_field_visit',
  'get_scouting_history',
];
const dupes = names.filter((n: string, i: number) => names.indexOf(n) !== i);
out.toolExposure = {
  registryCount: TOOL_REGISTRY.length,
  providerVisibleCount: providerVisibleTools().length,
  exportedSchemaCount: exportToolSchemas().length,
  duplicateNames: [...new Set(dupes)],
  infoToolsPresent: Object.fromEntries(
    infoNames.map((n) => [n, names.includes(n)]),
  ),
};

// ---- schema fallback arg keys for subscription tool surface ----
const schemas: any[] = exportToolSchemas();
function schemaFor(name: string): any {
  return (
    schemas.find((s: any) => s.name === name || s.tool?.name === name) ?? null
  );
}
function schemaArgKeys(s: any): string[] {
  if (!s) return [];
  const params = s.parameters ?? s.inputSchema ?? s.schema ?? s.tool?.parameters;
  const props = params?.properties ?? params?.schema?.properties;
  return props ? Object.keys(props) : [];
}
out.schemaFallbacks = Object.fromEntries(
  ['subscribe', 'get_advice', 'scout_field_visit', 'get_subscriptions'].map(
    (n) => [n, schemaArgKeys(schemaFor(n))],
  ),
);

// ---- 2. Orientation: does buildObservation / get_observation surface subscriptions? ----
const run0 = await createRun({ seed: SEED });
const obs = buildObservation(run0.state);
const obsJson = JSON.stringify(obs);
out.orientation = {
  observationKeyCount: Object.keys(obs as object).length,
  observationKeys: Object.keys(obs as object),
  observationMentionsSubscription: /subscription/i.test(obsJson),
  observationMentionsSubscribeTool: /subscribe/i.test(obsJson),
  opportunities: (obs as any).opportunities ?? [],
};

// ---- seed-1 run + sessions ----
const run = await createRun({ seed: SEED });

// ---- 3. Fidelity effect + reading delivery on get_advice (crop_consultant) ----
const base = createSession(run);
const pre = await invokeTool(base, 'get_advice', {
  source: 'crop_consultant',
  topic: 'price',
});
const preData = dataOf(pre);
const cashAfterPre = cash(base);

const subSession = createSession(run);
const cashBeforeSubscribe = cash(subSession);
const subRes = await invokeTool(subSession, 'subscribe', {
  subscriptionId: 'agronomy_service',
});
const cashAfterSubscribe = cash(subSession);
const post = await invokeTool(subSession, 'get_advice', {
  source: 'crop_consultant',
  topic: 'price',
});
const postData = dataOf(post);
const cashAfterPost = cash(subSession);

out.fidelityAndDelivery = {
  pre: {
    code: pre.code,
    observationValue: preData.observation?.value,
    observationError: preData.observation?.error,
    observationFidelity: preData.observationFidelity,
    lagDays: preData.lagDays,
    publishedLagDays: preData.publishedLagDays,
    observedAt: preData.observedAt,
    costCents: preData.costCents,
    cashAfter: cashAfterPre,
  },
  subscribe: {
    code: subRes.code,
    costCents: subRes.data?.costCents,
    cashBefore: cashBeforeSubscribe,
    cashAfter: cashAfterSubscribe,
    cashDelta: cashAfterSubscribe - cashBeforeSubscribe,
    activeSubscriptions: subRes.data?.subscription?.subscriptionId,
  },
  post: {
    code: post.code,
    observationValue: postData.observation?.value,
    observationError: postData.observation?.error,
    observationFidelity: postData.observationFidelity,
    lagDays: postData.lagDays,
    publishedLagDays: postData.publishedLagDays,
    observedAt: postData.observedAt,
    costCents: postData.costCents,
    cashAfter: cashAfterPost,
    cashDeltaFromPostVisit: cashAfterPost - cashAfterSubscribe,
  },
  readingValueChanged: preData.observation?.value !== postData.observation?.value,
  errorChanged: preData.observation?.error !== postData.observation?.error,
  fidelityTightened: postData.observationFidelity < preData.observationFidelity,
  lagReduced: postData.lagDays < preData.lagDays,
  visitFeeWaived: postData.costCents === 0 && preData.costCents > 0,
};

// ---- 4. Timeliness scoping: weather_premium (covers paid_weather_service, lagReduction 1)
// applied to market_analyst (lag 1, NOT covered) ----
const lagScope = createSession(run);
const mktPre = dataOf(
  await invokeTool(lagScope, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
  }),
);
await invokeTool(lagScope, 'subscribe', { subscriptionId: 'weather_premium' });
const mktPost = dataOf(
  await invokeTool(lagScope, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
  }),
);
out.lagScoping = {
  marketAnalystCoveredByWeatherPremium: false,
  lagBeforeWeatherSub: mktPre.lagDays,
  lagAfterWeatherSub: mktPost.lagDays,
  marketAnalystVisitCostAfter: mktPost.costCents,
  fidelityBefore: mktPre.observationFidelity,
  fidelityAfter: mktPost.observationFidelity,
  lagChangedForUncoveredSource: mktPre.lagDays !== mktPost.lagDays,
};

// ---- 4b. Fidelity scoping: advisory_desk does NOT cover herd_veterinarian,
// but adviceSubscriptionMultiplier defaults unrecognised kinds to ['advisory'] ----
const scopeFid = createSession(run);
const vetPre = dataOf(
  await invokeTool(scopeFid, 'get_advice', {
    source: 'herd_veterinarian',
    topic: 'price',
  }),
);
await invokeTool(scopeFid, 'subscribe', { subscriptionId: 'advisory_desk' });
const vetPost = dataOf(
  await invokeTool(scopeFid, 'get_advice', {
    source: 'herd_veterinarian',
    topic: 'price',
  }),
);
out.fidelityScoping = {
  veterinarianCoveredByAdvisoryDesk: false,
  fidelityBefore: vetPre.observationFidelity,
  fidelityAfter: vetPost.observationFidelity,
  errorBefore: vetPre.observation?.error,
  errorAfter: vetPost.observation?.error,
  visitCostAfter: vetPost.costCents,
  fidelityImprovedForUncoveredSource:
    vetPost.observationFidelity < vetPre.observationFidelity,
};

// ---- 5. Decision effect: advice observation written to state? ----
const advState = createSession(run);
const fieldsBefore = JSON.stringify(advState.run.state.fields);
const woBefore = JSON.stringify(
  (advState.run.state as any).workOrders ?? (advState.run.state as any).scheduling?.workOrders ?? null,
);
await invokeTool(advState, 'get_advice', {
  source: 'crop_consultant',
  topic: 'price',
});
const adviceVisits = (advState.run.state as any).extendedSystems?.infoNetwork?.adviceVisits;
const fieldsAfter = JSON.stringify(advState.run.state.fields);
const woAfter = JSON.stringify(
  (advState.run.state as any).workOrders ?? (advState.run.state as any).scheduling?.workOrders ?? null,
);
out.decisionEffect = {
  adviceVisitsAfter: adviceVisits,
  fieldsUnchangedByAdvice: fieldsBefore === fieldsAfter,
  workOrdersUnchangedByAdvice: woBefore === woAfter,
};

// ---- 6. Scouting reading value changes with subscription (stored on field seam) ----
const scoutRun = await createRun({ seed: SEED });
const scoutBase = createSession(scoutRun);
const fieldId = scoutRun.state.fields[0]?.id;
const sPre = await invokeTool(scoutBase, 'scout_field_visit', {
  fieldId,
  focus: 'nutrient',
});
const preObs = sPre.data?.record?.observation;
await invokeTool(scoutBase, 'subscribe', { subscriptionId: 'agronomy_service' });
const sPost = await invokeTool(scoutBase, 'scout_field_visit', {
  fieldId,
  focus: 'nutrient',
});
const postObs = sPost.data?.record?.observation;
const stored = (scoutBase.run.state.fields[0] as any).scoutingHistory?.[0];
out.scouting = {
  fieldId,
  preCode: sPre.code,
  postCode: sPost.code,
  prePrecision: preObs?.precision,
  postPrecision: postObs?.precision,
  preNitrate: preObs?.values?.nitrateNitrogenKgHa,
  postNitrate: postObs?.values?.nitrateNitrogenKgHa,
  preSubscriptionMultiplier: sPre.data?.subscriptionMultiplier,
  postSubscriptionMultiplier: sPost.data?.subscriptionMultiplier,
  readingChanged: preObs?.values?.nitrateNitrogenKgHa !== postObs?.values?.nitrateNitrogenKgHa,
  storedObservation: stored
    ? { pressure: stored.pressure, uncertainty: stored.uncertainty, source: stored.source }
    : null,
};

// ---- 7. 365-day persona season through the dispatcher (subscribe + readings) ----
const seasonRun = await createRun({ seed: SEED });
const season = createSession(seasonRun);
const subscribeRes = await invokeTool(season, 'subscribe', {
  subscriptionId: 'agronomy_service',
});
let ticks = 0;
let adviceReads = 0;
let endDayCalls = 0;
const endPhaseCodes: Record<string, number> = {};
for (let i = 0; i < 1460; i += 1) {
  if (i % 200 === 0) {
    const r = await invokeTool(season, 'get_advice', {
      source: 'crop_consultant',
      topic: 'price',
    });
    if (r.code === 'OK') adviceReads += 1;
  }
  const reflection = (season as any).reflectionPhase === true;
  const tool = reflection ? 'end_day' : 'end_phase';
  const res = await invokeTool(season, tool);
  endPhaseCodes[`${tool}:${res.code ?? (res.ok ? 'OK' : 'FAIL')}`] =
    (endPhaseCodes[`${tool}:${res.code ?? (res.ok ? 'OK' : 'FAIL')}`] ?? 0) + 1;
  if (reflection) endDayCalls += 1;
  if (res.ok !== false) ticks += 1;
}
const finalState = season.run.state;
out.season = {
  subscribeCode: subscribeRes.code,
  loopIterations: 1460,
  advancingCalls: ticks,
  endDayCalls,
  endPhaseCodes,
  adviceReads,
  finalClock: finalState.clock,
  finalCashCents: finalState.finance.cashCents,
  activeSubscriptionsInState:
    (finalState as any).extendedSystems?.infoNetwork?.subscriptions ?? [],
  adviceVisits: (finalState as any).extendedSystems?.infoNetwork?.adviceVisits ?? 0,
};

console.log('===SUBSCRIPTION_TIMELINESS_PROBE_BEGIN===');
console.log(JSON.stringify(out, null, 2));
console.log('===SUBSCRIPTION_TIMELINESS_PROBE_END===');
