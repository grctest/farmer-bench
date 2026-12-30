/**
 * Seed-1 probe: are get_observation and get_upcoming_obligations registered,
 * routed by the dispatcher, and callable from a fixed-seed run?
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-01-tool-exposure.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool, providerVisibleTools } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const obs: any = await invokeTool(session, 'get_observation', {});
const upc: any = await invokeTool(session, 'get_upcoming_obligations', {});
const visible = providerVisibleTools().map((t) => t.name);

console.log(JSON.stringify({
  seed,
  registry: {
    get_observation: findTool('get_observation') !== undefined,
    get_upcoming_obligations: findTool('get_upcoming_obligations') !== undefined,
    bothProviderVisible: ['get_observation', 'get_upcoming_obligations'].every((n) => visible.includes(n)),
  },
  dispatch: {
    get_observation: { ok: obs.ok, code: obs.code, hasDeadlines: Array.isArray(obs.data?.deadlines), deadlineCount: obs.data?.deadlines?.length ?? null },
    get_upcoming_obligations: { ok: upc.ok, code: upc.code, keys: Object.keys(upc.data ?? {}).sort() },
  },
}, null, 2));
