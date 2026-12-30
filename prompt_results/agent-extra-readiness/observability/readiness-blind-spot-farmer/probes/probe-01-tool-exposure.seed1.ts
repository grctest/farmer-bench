/**
 * Seed-1 probe: is `get_observation` registered, provider-visible, phase-admitted
 * and callable from a fixed-seed run, and does the same surface expose the
 * `husbandry_task` chore tool?
 * Run: bun prompt_results/agent-extra-readiness/observability/readiness-blind-spot-farmer/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const names = ['get_observation', 'husbandry_task', 'get_herd_status', 'manage_herd_work'];
const visible = new Set(providerVisibleTools().map((tool) => tool.name));
const admitted = new Set(
  availableToolsForState(run.state, 'morning').map((tool) => tool.name),
);
const schemas = new Set(exportToolSchemas().map((schema) => schema.name));

const registryRows = names.map((name) => {
  const tool = findTool(name);
  return {
    name,
    registered: tool !== undefined,
    phase: tool?.phase ?? null,
    providerVisible: visible.has(name),
    admittedMorning: admitted.has(name),
    schemaExported: schemas.has(name),
  };
});

const observe = await invokeTool(session, 'get_observation', {});
const observeData: any = observe.data ?? {};
const chore = await invokeTool(session, 'husbandry_task', {
  herdId: 'H-001',
  task: 'inspect',
});

console.log(
  JSON.stringify(
    {
      seed,
      registryRows,
      observeCall: {
        ok: observe.ok,
        code: observe.code,
        hasReadiness: observeData.readiness !== undefined,
        readinessKeys:
          observeData.readiness === undefined
            ? null
            : Object.keys(observeData.readiness),
        herdCareRowCount: observeData.readiness?.herdCare?.length ?? null,
      },
      husbandryCall: { ok: chore.ok, code: chore.code },
    },
    null,
    2,
  ),
);
