/**
 * Fixed-seed probe 1 — orientation and observability (seed 1).
 * What does the public tool surface expose about per-cell weather, grid
 * weather state, qDayByZone, nutrientQByZone and the GRID_LOD_DOWNGRADE notice?
 * Also forces an LOD downgrade through the live tick and checks whether the
 * notice reaches the agent-visible observation feed.
 * Run: bun prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../../src/farmbench/tools/registry.ts';
import {
  applyGridTickToState,
  GRID_LOD_NOTICE_CODE,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);
const state = () => session.run.state;
const field = state().fields[0]!;

const keysOf = (value: unknown) =>
  value !== null && typeof value === 'object'
    ? Object.keys(value as object).sort()
    : [];

const fieldStatus = await invokeTool(session, 'get_field_status', {
  field_ids: [field.id],
});
const gridStatus = await invokeTool(session, 'get_grid_status', {
  fieldId: field.id,
});
const observation = buildObservation(state(), { catalog });
const fieldRow =
  ((fieldStatus.data as any)?.fields ??
    (fieldStatus.data as any)?.items ??
    [])[0] ?? {};
const gridRow = ((gridStatus.data as any)?.grids ?? [])[0] ?? {};

// Force an LOD downgrade: a 1 m grid is ~13 MB, so a 0.001 MB cap forces 1→5→10.
const preNoticeIds = state().notices.map((notice) => notice.id);
const clock = { ...state().clock, phase: 'morning' as const };
const downgraded = applyGridTickToState(state(), seed, clock, {
  maxGridMB: 0.001,
});
const lodNotices = downgraded.notices.filter(
  (notice) => notice.code === GRID_LOD_NOTICE_CODE,
);
const observationAfter = buildObservation(downgraded, { catalog });
const observationNotices = ((observationAfter as any).notices ?? []) as Array<
  Record<string, unknown>
>;
const visibleLodNotice = observationNotices.find(
  (notice) => notice['code'] === GRID_LOD_NOTICE_CODE,
);

// Ask the grid tool again after the downgrade (its liveGrid reads last tick stats).
const gridAfter = await invokeTool(
  createSession({ ...run, state: downgraded }),
  'get_grid_status',
  { fieldId: field.id },
);
const gridAfterRow = ((gridAfter.data as any)?.grids ?? [])[0] ?? {};

const stateJson = JSON.stringify(fieldStatus.data);
const gridJson = JSON.stringify(gridStatus.data);

console.log(
  JSON.stringify(
    {
      seed,
      toolSurface: {
        toolCount: listTools().length,
        gridTools: listTools()
          .map((tool) => tool.name)
          .filter((name) => /grid|weather|spatial|zone/i.test(name)),
        weatherNamedTools: listTools()
          .filter((tool) => /weather/i.test(tool.name))
          .map((tool) => tool.name),
        toolsMentioningPerCell: listTools()
          .filter((tool) => /per.cell|cell/i.test(tool.description ?? ''))
          .map((tool) => tool.name)
          .slice(0, 12),
      },
      getFieldStatus: {
        code: fieldStatus.code,
        rowKeys: keysOf(fieldRow),
        mentionsQDay: /qDay|gridQuality/.test(stateJson),
        mentionsCellM: /cellM/.test(stateJson),
        mentionsWeatherOutlook: /weatherOutlook|forecastOutlook/.test(
          stateJson,
        ),
        mentionsPerCellWeather: /tempDelta|precipFactor|hailSwath|driftExposure/.test(
          stateJson,
        ),
      },
      getGridStatus: {
        code: gridStatus.code,
        rowKeys: keysOf(gridRow),
        liveGridKeys: keysOf(gridRow.liveGrid),
        lodKeys: keysOf((gridRow.liveGrid as any)?.lod),
        hasQDayByZone: /qDayByZone/.test(gridJson),
        hasNutrientQByZone: /nutrientQByZone/.test(gridJson),
        hasWeatherDelta: /tempDelta|precipFactor|hailSwath|driftExposure/.test(
          gridJson,
        ),
        hasZoneMoisture: /zoneMoistureMm/.test(gridJson),
        firstTickQDayByZone: (gridRow.liveGrid as any)?.lod?.qDayByZone ?? null,
        firstTickFieldQDay: (gridRow.liveGrid as any)?.lod?.fieldQDay ?? null,
        liveGridIsNull: gridRow.liveGrid === null,
      },
      observationBeforeTick: {
        topLevelKeys: keysOf(observation),
        mentionsGrid: /"grid"/.test(JSON.stringify(observation)),
        mentionsQDay: /"qDay"/.test(JSON.stringify(observation)),
        mentionsLod: /lod|LOD/.test(JSON.stringify(observation)),
        mentionsPerCellWeather: /tempDelta|precipFactor|hailSwath|driftExposure/.test(
          JSON.stringify(observation),
        ),
      },
      forcedLodDowngrade: {
        preNoticeIds,
        noticeCount: lodNotices.length,
        notices: lodNotices.map((notice) => ({
          id: notice.id,
          code: notice.code,
          message: notice.message,
          day: notice.day,
          phase: notice.phase,
        })),
        visibleInObservation: visibleLodNotice !== undefined,
        visibleNotice: visibleLodNotice ?? null,
        gridToolDegraded:
          (gridAfterRow.liveGrid as any)?.lod?.degraded ?? null,
        gridToolWarning: (gridAfterRow.liveGrid as any)?.lod?.warning ?? null,
        gridToolCellM: (gridAfterRow.liveGrid as any)?.cellM ?? null,
      },
    },
    null,
    2,
  ),
);