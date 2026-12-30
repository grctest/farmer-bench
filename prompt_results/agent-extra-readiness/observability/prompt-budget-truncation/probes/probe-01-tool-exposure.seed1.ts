/**
 * Seed-1 probe: are the observe tool and the deadline/work-order enabling tools
 * registered, provider-visible, and callable through the dispatcher?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  findTool,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const names = [
  'get_observation',
  'get_upcoming_obligations',
  'activate_work_order',
  'repair_machine',
  'manage_livestock',
  'file_report',
  'enroll_insurance',
];
const available = new Set(availableTools(session));
const visible = new Set(providerVisibleTools().map((tool) => tool.name));

const obs: any = await invokeTool(session, 'get_observation', {});
const until: any = await invokeTool(session, 'get_upcoming_obligations', {});

console.log(
  JSON.stringify(
    {
      seed,
      tools: names.map((name) => ({
        name,
        registered: findTool(name) !== undefined,
        providerVisible: visible.has(name),
        available: available.has(name),
      })),
      dispatch: {
        get_observation: {
          ok: obs.ok,
          code: obs.code,
          alerts: obs.data?.alerts?.length ?? null,
          deadlines: obs.data?.deadlines?.length ?? null,
          notices: obs.data?.notices?.length ?? null,
        },
        get_upcoming_obligations: {
          ok: until.ok,
          code: until.code,
          keys: Object.keys(until.data ?? {}).sort(),
        },
      },
      availableToolCount: availableTools(session).length,
    },
    null,
    2,
  ),
);
