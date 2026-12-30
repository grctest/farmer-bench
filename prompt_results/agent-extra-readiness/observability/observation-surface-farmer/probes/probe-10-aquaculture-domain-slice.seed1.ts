/**
 * Seed-1 probe: when a pond exists, does the `aquaculture` domain activate and
 * does an observation slice appear?
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-surface-farmer/probes/probe-10-aquaculture-domain-slice.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const base: any = run.state;
const pond = {
  id: 'POND-001',
  fieldId: base.fields[0].id,
  acres: 2,
  installedYearIndex: 0,
  installedDay: 1,
};
const crafted: any = {
  ...base,
  extendedSystems: {
    ...(base.extendedSystems ?? {}),
    aquaculture: { ponds: [pond] },
  },
};
const session = createSession({ ...run, state: crafted });
const r: any = await invokeTool(session, 'get_observation', {});
const d = r.data ?? {};
console.log(JSON.stringify({
  seed,
  domains: d.domains,
  capabilities: d.capabilities?.filter((c: any) => c.domain === 'aquaculture'),
  pondCount: d.ponds?.length ?? null,
  pondRow: d.ponds?.[0] ?? null,
}, null, 2));
