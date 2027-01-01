/**
 * Fixed-seed probe 3 — live dispatcher loop (seed 1, realism_v1).
 * Plants an uneven 36/4 ac two-zone stand, warms the rollup cache, advances a
 * real day through `advance_one_day`, and checks: cache version/bumps, zone
 * mean coherence, field quality (qDayRollup), agent visibility via
 * `get_grid_status`, and whether quality reaches NAV.
 * Run: bun prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer/probes/probe-03-live-dispatcher-loop.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { plantZone } from '../../../../../src/farmbench/engine/crop-zones.ts';
import { buildGridRefForField } from '../../../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import {
  cachedZoneMean,
  rollupCacheStats,
} from '../../../../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  gridEntryFor,
  zoneStripsForField,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { zoneMean } from '../../../../../src/farmbench/engine/spatial/layers.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run: any = await createRun({ seed, catalog });
const base = run.state;
const field = base.fields[0]!;

let zones: any = [
  { id: 'Z-01', acres: 36, yieldPotentialPct: 110, soilClass: 'B' },
  { id: 'Z-02', acres: 4, yieldPotentialPct: 90, soilClass: 'B' },
];
for (const zone of zones) {
  zones = plantZone(zones, {
    fieldId: field.id,
    zoneId: zone.id,
    cropId: 'winter_wheat',
    day: 1,
    yearIndex: 0,
    zoneAcres: zone.acres,
    soilTempC: 5,
    catalogMaxYield: 120,
    referencePriceCentsPerUnit: 500,
  });
}
run.state = {
  ...base,
  fields: [
    {
      ...field,
      zones,
      gridRef: buildGridRefForField({
        fieldId: field.id,
        widthM: field.widthM,
        lengthM: field.lengthM,
        cellM: 1,
      }),
    },
  ],
};
const session = createSession(run);
const world = session.gridWorld;
const cache = world.rollupCache;

// Orientation before any tick: the live grid does not exist yet, so no zone
// mean, no cache version and no quality is observable to the agent.
const gridBefore: any = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const gridRowBefore = (gridBefore.data as any)?.grids?.[0] ?? {};
const beforeNav = computeNav(session.run.state);

// Day 1: the tick allocates the grid and closes Night quality.
await invokeTool(session, 'advance_one_day', {});
const stateDay1: any = session.run.state;
const fieldDay1: any = stateDay1.fields[0];
const qualityDay1 = stateDay1.gridQuality?.fields?.[fieldDay1.id] ?? null;

// Warm the rollup cache mid-run (miss, then hit) on the live grid.
let warmMidRun: Record<string, unknown> | null = null;
let preTickCached: number | null = null;
let preTickCachedStats: ReturnType<typeof rollupCacheStats> | null = null;
const entryDay1 = gridEntryFor(seed, fieldDay1.id, world);
if (entryDay1 !== undefined) {
  const strips = zoneStripsForField(entryDay1.field, fieldDay1.acres, [
    { id: 'Z-01', acres: 36 },
    { id: 'Z-02', acres: 4 },
  ]);
  const first = cachedZoneMean(cache, entryDay1.field, 'moistureMm', 'Z-01', strips['Z-01'] ?? []);
  const second = cachedZoneMean(cache, entryDay1.field, 'moistureMm', 'Z-01', strips['Z-01'] ?? []);
  preTickCached = second;
  const statsWarm = rollupCacheStats(cache);
  preTickCachedStats = statsWarm;
  warmMidRun = { first, second, stats: statsWarm };
}

// Day 2: force a dirty tick with a seeded hail event so every chunk is
// re-marked; the dirty-version must bump and clear the warmed entries.
const startTick = stateDay1.clock.ticks;
session.run.state = {
  ...stateDay1,
  events: [
    ...(stateDay1.events ?? []),
    {
      id: `EVT-PROBE-HAIL-${startTick}`,
      eventId: 'hail',
      name: 'Probe hail',
      day: stateDay1.clock.day,
      yearIndex: stateDay1.clock.yearIndex,
      phase: stateDay1.clock.phase,
      startTick,
      expiresAtTick: startTick + 4,
      severity: 'high',
      affectedSystems: ['agronomy'],
    } as any,
  ],
};
await invokeTool(session, 'advance_one_day', {});
const stateAfter: any = session.run.state;
const fieldAfter: any = stateAfter.fields[0];
const qualityAfter = stateAfter.gridQuality?.fields?.[fieldAfter.id] ?? null;
const statsAfter = rollupCacheStats(cache);

const entryAfter = gridEntryFor(seed, fieldAfter.id, world);
let rereadAfter: Record<string, unknown> | null = null;
let inventory: Record<string, unknown> | null = null;
if (entryAfter !== undefined) {
  const strips = zoneStripsForField(entryAfter.field, fieldAfter.acres, [
    { id: 'Z-01', acres: 36 },
    { id: 'Z-02', acres: 4 },
  ]);
  const cached = cachedZoneMean(cache, entryAfter.field, 'moistureMm', 'Z-01', strips['Z-01'] ?? []);
  const fresh = zoneMean(entryAfter.field, 'moistureMm', strips['Z-01'] ?? []);
  rereadAfter = {
    preTickCached,
    postTickCached: cached,
    freshZoneMean: fresh,
    coherent: cached === fresh,
    valueChanged: preTickCached !== cached,
  };
  const zoneMoisture: Record<string, number> = {};
  for (const zone of fieldAfter.zones ?? []) {
    zoneMoisture[zone.id] = cachedZoneMean(
      cache,
      entryAfter.field,
      'moistureMm',
      zone.id,
      strips[zone.id] ?? [],
    );
  }
  inventory = {
    zoneMoistureMm: zoneMoisture,
    fieldQDayCell0: entryAfter.field.qDay[0] ?? null,
  };
}

const gridAfter: any = await invokeTool(session, 'get_grid_status', {
  fieldId: fieldAfter.id,
});
const gridRowAfter = (gridAfter.data as any)?.grids?.[0] ?? {};
const fieldStatusAfter: any = await invokeTool(session, 'get_field_status', {
  fieldId: fieldAfter.id,
});
const fieldStatusJson = JSON.stringify(fieldStatusAfter.data);

// Does quality reach NAV? Vary the settled qDayByZone inside the same run,
// using the day-1 close. The stand's biological yield is pinned so the check
// isolates the quality multiplier instead of depending on day-1 GDD accrual.
const navVariants: Record<string, unknown> = {};
const settled = stateDay1.gridQuality?.fields?.[fieldDay1.id];
if (settled !== undefined) {
  const pinnedZones = (fieldDay1.zones ?? []).map((zone: any) => ({
    ...zone,
    cropStand:
      zone.cropStand === undefined
        ? undefined
        : { ...zone.cropStand, biologicalYieldPerAcre: 10 },
  }));
  const pinnedDay1 = {
    ...stateDay1,
    fields: stateDay1.fields.map((candidate: any) =>
      candidate.id === fieldDay1.id ? { ...candidate, zones: pinnedZones } : candidate,
    ),
  };
  for (const [label, q1, q2] of [
    ['flat', 1, 1],
    ['low', 0.2, 0.2],
  ] as const) {
    const variant = {
      ...pinnedDay1,
      gridQuality: {
        fields: {
          ...pinnedDay1.gridQuality.fields,
          [fieldDay1.id]: {
            ...settled,
            qDay: (q1 * 36 + q2 * 4) / 40,
            qDayByZone: { 'Z-01': q1, 'Z-02': q2 },
          },
        },
      },
    };
    navVariants[label] = {
      qDayByZone: { 'Z-01': q1, 'Z-02': q2 },
      growingCrops: computeNav(variant).growingCrops,
    };
  }
}

console.log(
  JSON.stringify(
    {
      preTick: {
        gridStatusLiveGridIsNull: gridRowBefore.liveGrid === null,
        navGrowingCrops: beforeNav.growingCrops,
      },
      midRun: {
        day: stateDay1.clock.day,
        gridQualityDay1: qualityDay1
          ? { qDay: qualityDay1.qDay, qDayByZone: qualityDay1.qDayByZone }
          : null,
        warmZoneMean: warmMidRun,
        cachedStatsBeforeDirtyTick: preTickCachedStats,
      },
      afterTwoDays: {
        clock: stateAfter.clock,
        gridQuality: qualityAfter
          ? {
              qDay: qualityAfter.qDay,
              qDayByZone: qualityAfter.qDayByZone,
              day: qualityAfter.day,
            }
          : null,
        cacheStats: statsAfter,
        rereadZoneMean: rereadAfter,
        inventory,
      },
      agentVisibility: {
        gridStatus: {
          cache: gridRowAfter.liveGrid?.cache ?? null,
          zoneMoistureMm: gridRowAfter.liveGrid?.zoneMoistureMm ?? null,
          lodFieldQDay: gridRowAfter.liveGrid?.lod?.fieldQDay ?? null,
          qDayByZone: gridRowAfter.liveGrid?.lod?.qDayByZone ?? null,
        },
        fieldStatusMentionsQDay: /qDay/.test(fieldStatusJson),
      },
      navSensitivity: navVariants,
    },
    null,
    2,
  ),
);