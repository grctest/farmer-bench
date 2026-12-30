/**
 * Fixed-seed probe 1 — orientation under seed 1 (realism_v1).
 * Does the public tool surface show zone means, rollup cache version and
 * field quality before the agent acts?
 * Run: bun prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { gridTickEnabled } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { rollupCacheStats } from '../../../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = run.state;
const field = state.fields[0]!;
const cache = session.gridWorld.rollupCache;

const observation = buildObservation(state, { catalog });
const obsJson = JSON.stringify(observation);

const fieldStatus: any = await invokeTool(session, 'get_field_status', {
  fieldId: field.id,
});
const fieldStatusJson = JSON.stringify(fieldStatus.data);
const gridStatus: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const gridJson = JSON.stringify(gridStatus.data);
const nav: any = await invokeTool(session, 'get_nav_breakdown', { limit: 5 });
const management: any = await invokeTool(session, 'get_management_zones', {
  fieldId: field.id,
});

const gridRow = (gridStatus.data as any)?.grids?.[0] ?? {};
console.log(
  JSON.stringify(
    {
      seed,
      ruleset: {
        rulesetId: (state as any).runConfig?.rulesetId ?? null,
        gridTickEnabled: gridTickEnabled(state),
      },
      zones: (field.zones ?? []).map((zone: any) => ({
        id: zone.id,
        acres: zone.acres,
        yieldPotentialPct: zone.yieldPotentialPct,
      })),
      cacheBeforeActing: rollupCacheStats(cache),
      observation: {
        mentionsZones: /"zones"/.test(obsJson),
        mentionsZoneAcres: /"acres"/.test(obsJson),
        mentionsQDay: /qDay/.test(obsJson),
        mentionsGridQuality: /gridQuality/.test(obsJson),
        mentionsCacheVersion: /cacheVersion|rollupCache/.test(obsJson),
      },
      fieldStatus: {
        code: fieldStatus.code,
        mentionsQDay: /qDay/.test(fieldStatusJson),
        mentionsQuality: /quality/i.test(fieldStatusJson),
        mentionsCache: /cache/i.test(fieldStatusJson),
      },
      managementZones: {
        code: management.code,
        mentionsQDay: /qDay/.test(JSON.stringify(management.data)),
      },
      gridStatus: {
        code: gridStatus.code,
        gridRef: gridRow.grid ?? null,
        liveGridIsNull: gridRow.liveGrid === null,
        liveGridCache: gridRow.liveGrid?.cache ?? null,
        zoneMoistureMm: gridRow.liveGrid?.zoneMoistureMm ?? null,
        lodFieldQDay: gridRow.liveGrid?.lod?.fieldQDay ?? null,
        qDayByZone: gridRow.liveGrid?.lod?.qDayByZone ?? null,
        mentionsQDay: /qDay/.test(gridJson),
        mentionsCacheVersion: /"version"/.test(gridJson),
      },
      nav: {
        code: nav.code,
        totalCents: nav.data?.totalCents ?? null,
        growingCrops: nav.data?.components?.growingCrops ?? null,
      },
    },
    null,
    2,
  ),
);