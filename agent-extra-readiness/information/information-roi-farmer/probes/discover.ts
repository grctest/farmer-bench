/** Discovery probe for the information-roi-farmer audit (seed 1). */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import { varietiesForCrop } from '../../../../src/farmbench/engine/varieties.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = TOOL_REGISTRY.map((t) => t.name).sort();
const infoTools = names.filter((n) =>
  /sensor|subscri|scout|trial|value_of_information|observation|forecast|marketing_plan|advice|profit|lever/i.test(n),
);
const obs = await invokeTool(session, 'get_observation', {});
const levers = await invokeTool(session, 'get_profit_levers', {});

console.log(JSON.stringify({
  seed: '1',
  clock: run.state.clock,
  cashCents: run.state.finance.cashCents,
  fields: run.state.fields.map((f) => ({
    id: f.id,
    acres: f.acres,
    crop: f.cropStand?.cropId ?? null,
    scoutingHistory: (f.scoutingHistory ?? []).length,
  })),
  toolCount: names.length,
  infoTools,
  infoToolSchemas: TOOL_REGISTRY.filter((t) =>
    ['buy_sensor', 'subscribe', 'scout_field_visit', 'run_strip_trial', 'get_value_of_information', 'get_sensors', 'get_subscriptions', 'scout_field', 'get_trial_results'].includes(t.name),
  ).map((t) => ({ name: t.name, domain: t.domain, phase: t.phase, schema: t.schema })),
  observationOk: obs.ok,
  observationKeys: obs.ok ? Object.keys(obs.data as object).sort() : [],
  leversOk: levers.ok,
  leversSample: levers.ok ? (levers.data as unknown) : levers.data,
  cropVarieties: ['corn', 'soybean'].map((c) => ({ crop: c, varieties: varietiesForCrop(c).map((v) => v.id) })),
}, null, 2));
