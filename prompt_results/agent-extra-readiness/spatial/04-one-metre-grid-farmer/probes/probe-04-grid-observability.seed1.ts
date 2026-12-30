/**
 * Fixed-seed probe 4 — what the agent can observe about the 1 m grid after a
 * day, and whether grid quality reaches any decision surface (seed 1).
 * Run: bun prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer/probes/probe-04-grid-observability.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = () => session.run.state;
const field = state().fields[0]!;

const before: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});

for (let step = 0; step < 3; step += 1) {
  await invokeTool(session, 'end_phase', {});
}
if (session.reflectionPhase) await invokeTool(session, 'end_day', {});

const after: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const row: any = (after.data?.grids ?? [])[0] ?? {};
const observation: any = buildObservation(state(), { catalog });
const obsField = ((observation?.fields ?? []) as any[]).find(
  (f) => f.id === field.id || f.fieldId === field.id,
);

console.log(
  JSON.stringify(
    {
      seed,
      before: {
        code: before.code,
        liveGrid: row.liveGrid ?? null,
      },
      afterDay: {
        code: after.code,
        rowKeys: Object.keys(row).sort(),
        liveGridKeys: Object.keys(row.liveGrid ?? {}).sort(),
        liveGrid: row.liveGrid ?? null,
        grid: row.grid ?? null,
      },
      gridQualityOnState: state().gridQuality ?? null,
      observation: {
        fieldKeys: obsField === undefined ? null : Object.keys(obsField).sort(),
        mentionsGridQuality: /gridQuality|qDay/.test(JSON.stringify(observation)),
        mentionsGrid: /"grid"/.test(JSON.stringify(observation)),
      },
    },
    null,
    2,
  ),
);
