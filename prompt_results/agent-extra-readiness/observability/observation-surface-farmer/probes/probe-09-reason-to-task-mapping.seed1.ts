/**
 * Seed-1 probe: can the agent pass a published herd-care `due` reason straight
 * into husbandry_task's `task` argument, or do the vocabularies diverge?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-09-reason-to-task-mapping.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const attempts = [];
for (const task of ['feed_reserve_empty', 'inspection', 'pen_cleaning_due', 'feed', 'inspect', 'pen_cleaning']) {
  const r: any = await invokeTool(session, 'husbandry_task', { herdId: 'H-001', task });
  attempts.push({ task, ok: r.ok, code: r.code, issues: r.data?.issues ?? null });
}
console.log(JSON.stringify({ seed, attempts }, null, 2));
