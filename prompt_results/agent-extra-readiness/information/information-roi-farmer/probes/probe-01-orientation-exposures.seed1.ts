/**
 * Seed-1 probe: orientation, tool exposure, descriptive-only VoI check, and
 * the four real purchase tools (buy_sensor, subscribe, scout_field_visit,
 * run_strip_trial) through the public dispatcher.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/information-roi-farmer/probes/probe-01-orientation-exposures.seed1.ts
 */
import { createRun, navSnapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';

function stateHashOf(session: any): string {
  try {
    return JSON.stringify(session.run.state).length + ':' + session.run.state.finance.cashCents;
  } catch {
    return 'err';
  }
}

const run = await createRun({ seed });
const session = createSession(run);
const state0 = session.run.state;

const toolNamesByPhase: Record<string, string[]> = {};
for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
  toolNamesByPhase[phase] = availableToolsForState(state0, phase as any).map(
    (tool: any) => tool.name,
  );
}

const obs: any = await invokeTool(session, 'get_observation');
const infoView = obs.data?.info;
const cat = obs.data?.catalogues;

const out: Record<string, unknown> = {
  seed,
  clock: state0.clock,
  fieldIds: state0.fields.map((f: any) => ({ id: f.id, acres: f.acres, cropId: f.cropStand?.cropId ?? null })),
  orientation: {
    observationInfoSlicePresent: infoView !== undefined,
    infoKeys: infoView === undefined ? [] : Object.keys(infoView),
    infoEnablingTool: infoView?.enablingTool ?? null,
    availableSubscriptionsCount: infoView?.availableSubscriptions?.length ?? null,
    firstAvailableSubscription: infoView?.availableSubscriptions?.[0] ?? null,
    sensorCatalogueCount: cat?.sensors?.length ?? null,
    sensorCatalogueFirst: cat?.sensors?.[0] ?? null,
    sensorCatalogueEnablingTool: cat?.enablingTool ?? null,
    opportunitiesMentioningInfo: (obs.data?.opportunities ?? []).filter((o: any) =>
      ['subscribe', 'buy_sensor', 'scout_field_visit', 'run_strip_trial'].includes(o.tool),
    ),
    infoToolsExposedByPhase: {
      buy_sensor: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('buy_sensor')]),
      ),
      subscribe: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('subscribe')]),
      ),
      scout_field_visit: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('scout_field_visit')]),
      ),
      run_strip_trial: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('run_strip_trial')]),
      ),
      get_value_of_information: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('get_value_of_information')]),
      ),
      get_sensors: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('get_sensors')]),
      ),
      get_subscriptions: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('get_subscriptions')]),
      ),
      get_scouting_history: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('get_scouting_history')]),
      ),
      get_trial_results: Object.fromEntries(
        Object.entries(toolNamesByPhase).map(([p, names]) => [p, names.includes('get_trial_results')]),
      ),
    },
  },
};

// ---------- descriptive-only check for get_value_of_information ----------
const beforeVoiCash = session.run.state.finance.cashCents;
const beforeVoiNav = navSnapshot(session.run).navCents;
const beforeVoiSensors = session.run.state.extendedSystems?.infoNetwork?.sensors?.length ?? 0;
const voi: any = await invokeTool(session, 'get_value_of_information');
const afterVoiCash = session.run.state.finance.cashCents;
const afterVoiNav = navSnapshot(session.run).navCents;
out.valueOfInformation = {
  code: voi.code,
  dataKeys: Object.keys(voi.data ?? {}),
  summary: voi.data?.summary ?? null,
  pricingHasSensors: voi.data?.pricing?.sensors?.length ?? null,
  pricingHasSubscriptions: voi.data?.pricing?.subscriptions?.length ?? null,
  pricingHasScouting: voi.data?.pricing?.scouting?.length ?? null,
  pricingSensorFirst: voi.data?.pricing?.sensors?.[0] ?? null,
  pricingScoutingFirst: voi.data?.pricing?.scouting?.[0] ?? null,
  pricingTrialFirst: voi.data?.pricing?.trials?.[0] ?? null,
  cashBefore: beforeVoiCash,
  cashAfter: afterVoiCash,
  navBefore: beforeVoiNav,
  navAfter: afterVoiNav,
  mutatedCash: afterVoiCash !== beforeVoiCash,
  mutatedNav: afterVoiNav !== beforeVoiNav,
  sensorCountBefore: beforeVoiSensors,
  sensorCountAfter: session.run.state.extendedSystems?.infoNetwork?.sensors?.length ?? 0,
};

const fieldId = state0.fields[0]!.id;

// ---------- buy_sensor ----------
const cash0 = session.run.state.finance.cashCents;
const nav0 = navSnapshot(session.run).navCents;
const buySensor: any = await invokeTool(session, 'buy_sensor', {
  sensorId: 'soil_moisture_probe',
  fieldId,
});
const cash1 = session.run.state.finance.cashCents;
out.buySensor = {
  code: buySensor.code,
  data: buySensor.data,
  cashBefore: cash0,
  cashAfter: cash1,
  cashDelta: cash1 - cash0,
  navDelta: navSnapshot(session.run).navCents - nav0,
  installedSensorsInInfo: session.run.state.extendedSystems?.infoNetwork?.sensors?.length ?? 0,
  sensorsInState: session.run.state.sensors?.length ?? 0,
};

// ---------- subscribe ----------
const cash2 = session.run.state.finance.cashCents;
const sub: any = await invokeTool(session, 'subscribe', {
  subscriptionId: 'agronomy_service',
});
const cash3 = session.run.state.finance.cashCents;
out.subscribe = {
  code: sub.code,
  data: sub.data,
  cashBefore: cash2,
  cashAfter: cash3,
  cashDelta: cash3 - cash2,
  subscriptionRecords:
    session.run.state.extendedSystems?.infoNetwork?.subscriptionRecords ?? null,
};

// ---------- scout_field_visit (nutrient, bare ground allowed) ----------
const cash4 = session.run.state.finance.cashCents;
const scout: any = await invokeTool(session, 'scout_field_visit', {
  fieldId,
  focus: 'nutrient',
});
const cash5 = session.run.state.finance.cashCents;
out.scoutFieldVisit = {
  code: scout.code,
  costCents: scout.data?.record?.costCents ?? null,
  ownerHours: scout.data?.record?.ownerHours ?? null,
  sensorMultiplier: scout.data?.sensorMultiplier ?? null,
  subscriptionMultiplier: scout.data?.subscriptionMultiplier ?? null,
  recordFocus: scout.data?.record?.focus ?? null,
  recordValues: scout.data?.record?.observation?.values ?? null,
  recordPrecision: scout.data?.record?.observation?.precision ?? null,
  recordErrorBand: scout.data?.record?.observation?.errorBand ?? null,
  cashBefore: cash4,
  cashAfter: cash5,
  cashDelta: cash5 - cash4,
  historyCount:
    session.run.state.extendedSystems?.infoNetwork?.scoutingHistory?.[0]?.records?.length ?? null,
};

// ---------- run_strip_trial ----------
const varieties: any = await invokeTool(session, 'get_crop_guide', {
  cropId: 'corn_early',
});
const cash6 = session.run.state.finance.cashCents;
const trial: any = await invokeTool(session, 'run_strip_trial', {
  fieldId,
  cropId: 'corn',
  varietyA: 'corn_early_95rm',
  varietyB: 'corn_full_110rm',
  durationYears: 1,
  replicates: 2,
});
const cash7 = session.run.state.finance.cashCents;
out.runStripTrial = {
  code: trial.code,
  dataKeys: trial.data === undefined ? [] : Object.keys(trial.data),
  costCents: trial.data?.costCents ?? null,
  ownerHours: trial.data?.ownerHours ?? null,
  trial: trial.data?.trial ?? null,
  estimate: trial.data?.estimate ?? null,
  cashBefore: cash6,
  cashAfter: cash7,
  cashDelta: cash7 - cash6,
  stripTrialsInInfo: session.run.state.extendedSystems?.infoNetwork?.stripTrials?.length ?? 0,
  stripTrialsInState: session.run.state.stripTrials?.length ?? 0,
  varietyGuideSample: Array.isArray(varieties.data?.varieties)
    ? varieties.data.varieties.slice(0, 3)
    : null,
};

// ---------- post-purchase reads ----------
const candles: any = await invokeTool(session, 'get_sensors');
out.postGetSensors = {
  code: candles.code,
  activeCount: candles.data?.sensors?.length ?? null,
  catalogueCount: candles.data?.catalogue?.length ?? null,
  residualBySensorId: candles.data?.residualBySensorId ?? null,
};

const subs: any = await invokeTool(session, 'get_subscriptions');
out.postGetSubscriptions = {
  code: subs.code,
  activeCount: subs.data?.subscriptions?.length ?? null,
  noiseMultiplier: subs.data?.noiseMultiplier ?? null,
};

const sh: any = await invokeTool(session, 'get_scouting_history', { fieldId });
out.postGetScoutingHistory = {
  code: sh.code,
  summaries: sh.data?.summaries ?? null,
  recordCount: sh.data?.fields?.[0]?.records?.length ?? null,
};

const tr: any = await invokeTool(session, 'get_trial_results', { fieldId });
out.postGetTrialResults = {
  code: tr.code,
  data: tr.data ?? null,
};

console.log(JSON.stringify(out, null, 2));
