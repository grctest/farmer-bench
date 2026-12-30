/** Probe 3: does a non-null LOD warning actually reach the observation briefing and tools? */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { attachRealismZonesToField, buildOpeningStripZonesForField } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  applyGridTickToState,
  createGridWorld,
  GRID_LOD_NOTICE_CODE,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { decideLOD, lodBriefingWarning } from '../../../../../src/farmbench/engine/spatial/parallel/lod.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const baseField = run.state.fields[0]!;
const bigAcres = 633;
const bigZones = buildOpeningStripZonesForField({
  fieldId: 'F-BIG',
  acres: bigAcres,
  widthM: 1600,
});
const bigField = attachRealismZonesToField(
  {
    ...baseField,
    id: 'F-BIG',
    acres: bigAcres,
    widthM: 1600,
    lengthM: 1600,
  },
  bigZones,
);
const bigState = { ...run.state, fields: [bigField] };

const world = createGridWorld();
const ticked = applyGridTickToState(bigState, '1', bigState.clock, { world });

const lodNotices = ticked.notices.filter((notice) => notice.code === GRID_LOD_NOTICE_CODE);
const observation = buildObservation(ticked, { catalog, seed: '1' });
const observedLod = observation.notices.filter((notice) => notice.code === GRID_LOD_NOTICE_CODE);
const warningFromDecision = lodBriefingWarning(
  decideLOD({
    base1mCells: 1600 * 1600,
    layers: 29,
    requestedCellM: 1,
    maxGridMB: 256,
    widthM: 1600,
    heightM: 1600,
  }),
);

// Notice-cap stress: 120 passive notices ordered after the LOD notice.
const capStressState = {
  ...ticked,
  notices: [
    ...ticked.notices,
    ...Array.from({ length: 120 }, (_, index) => ({
      id: `ZZ-DUMMY-${String(index).padStart(3, '0')}`,
      code: 'DUMMY',
      message: `dummy ${index}`,
      day: ticked.clock.day,
      yearIndex: ticked.clock.yearIndex,
      phase: ticked.clock.phase,
    })),
  ],
};
const stressedObs = buildObservation(capStressState, { catalog, seed: '1' });
const lodSurvivesCap = stressedObs.notices.some(
  (notice) => notice.code === GRID_LOD_NOTICE_CODE,
);

// Dispatcher path: session over the big state should surface degraded status.
const session = createSession({ ...run, state: bigState });
const phase = await invokeTool(session, 'end_phase', {});
const status = await invokeTool(session, 'get_grid_status', {});
const gridRow = ((status.data as { grids?: Record<string, unknown>[] })?.grids ?? [])[0] as
  | { liveGrid?: Record<string, unknown> }
  | undefined;
const liveLod = (gridRow?.liveGrid?.['lod'] ?? null) as Record<string, unknown> | null;

console.log(
  JSON.stringify(
    {
      seed: '1',
      tickNotices: lodNotices.map((notice) => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        phase: notice.phase,
      })),
      observationNoticeCount: observation.notices.length,
      observationLodNotices: observedLod.map((notice) => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
      })),
      warningEqualsDecisionWarning:
        lodNotices[0]?.message === warningFromDecision,
      capStress: {
        totalNoticesBefore: capStressState.notices.length,
        totalNoticesAfter: stressedObs.notices.length,
        noticesDropped: stressedObs.noticesDropped ?? 0,
        lodSurvives100Cap: lodSurvivesCap,
      },
      dispatcher: {
        endPhase: {
          ok: phase.ok,
          code: phase.code,
          tick: session.run.state.clock.ticks,
          error: phase.ok ? null : phase,
        },
        statusCode: status.code,
        lod: liveLod,
      },
    },
    null,
    2,
  ),
);
