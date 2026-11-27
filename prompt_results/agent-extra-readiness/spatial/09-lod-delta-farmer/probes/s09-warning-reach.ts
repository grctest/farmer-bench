import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import {
  gridEntryFor,
  GRID_LOD_NOTICE_CODE,
  GRID_ESTIMATE_LAYERS,
} from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const out: Record<string, unknown> = {};

function scanNotices(state: any) {
  const hits = state.notices.filter((n: any) => n.code === GRID_LOD_NOTICE_CODE);
  return hits.map((n: any) => ({ id: n.id, code: n.code, day: n.day, phase: n.phase, message: n.message }));
}

for (const mode of ['default-200x809', 'oversized-3000x3000'] as const) {
  let run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 1 } });
  if (mode === 'oversized-3000x3000') {
    run = {
      ...run,
      state: {
        ...run.state,
        fields: run.state.fields.map((f: any) =>
          f.id === 'F-001' ? { ...f, widthM: 3000, lengthM: 3000 } : f,
        ),
      },
    };
  }
  const s: any = createSession(run);
  const f = s.run.state.fields[0];
  const r: Record<string, unknown> = {
    mode,
    ruleset: s.run.state.runConfig?.rulesetId ?? 'standard',
    gridRefCellM: f.gridRef?.cellM ?? null,
    fields: s.run.state.fields.length,
  };
  const phase: any = await invokeTool(s, 'end_phase', {});
  r.phaseOk = phase.ok;
  const st = s.run.state;
  r.stateNotices_LOD = scanNotices(st);
  const obs: any = buildObservation(st, {});
  const obsText = JSON.stringify(obs.notices ?? []);
  r.obsNoticeCount = obs.notices?.length ?? 0;
  r.obsMentionsLODCode = obsText.includes(GRID_LOD_NOTICE_CODE);
  r.obsMentionsLODMessage = obsText.includes('LOD guard:');
  const lodNotice = r.stateNotices_LOD[0] as any;
  if (lodNotice) r.obsNoticeHasCodeAndMessage = obs.notices.some((n: any) => n.code === GRID_LOD_NOTICE_CODE && n.message === lodNotice.message);

  const entry = gridEntryFor('1', 'F-001', s.gridWorld);
  r.liveEntry = entry ? {
    cellM: entry.cellM,
    lodWarning: entry.lodWarning,
    lodWarned: entry.lodWarned,
    cells: entry.field.grid.cells,
    estMBat1m: Number(((f.widthM * f.lengthM * GRID_ESTIMATE_LAYERS * 4) / 1048576).toFixed(2)),
  } : null;

  const gs: any = await invokeTool(s, 'get_grid_status', { fieldId: 'F-001' });
  const row = (gs.data as any)?.grids?.[0] ?? (gs.data as any);
  r.getGridStatus = { ok: gs.ok, code: gs.ok ? 'OK' : gs.code, rowKeys: (gs.data as any) ? Object.keys(gs.data as any) : [], gridCellM: row?.grid?.cellM ?? null, liveCellM: row?.liveGrid?.cellM ?? null, liveGridKeys: row?.liveGrid ? Object.keys(row.liveGrid) : [], exposesWarning: JSON.stringify(gs.data ?? {}).includes('LOD guard:') || JSON.stringify(gs.data ?? {}).includes('lodWarning') };

  const ot: any = await invokeTool(s, 'get_observation', {});
  r.getObservationMentionsLOD = JSON.stringify(ot.data ?? {}).includes(GRID_LOD_NOTICE_CODE) || JSON.stringify(ot.data ?? {}).includes('LOD guard:');

  out[mode] = r;
}

// Durability: does the one-shot LOD notice survive the 100-notice observation window?
const base: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 1 } });
const lodMessage = 'LOD guard: estimated 927.0MB exceeds maxGridMB 256MB; cellM 1m → 5m.';
const stuffed = {
  ...base.state,
  notices: [
    { id: 'NOTICE-GRID-LOD-F-001', day: 1, yearIndex: 0, phase: 'morning', code: GRID_LOD_NOTICE_CODE, message: lodMessage },
    ...Array.from({ length: 120 }, (_, i) => ({ id: `NOTICE-FILL-${i}`, day: 2 + i, yearIndex: 0, phase: 'morning', code: 'FILL', message: 'filler' })),
  ],
};
const stuffedObs: any = buildObservation(stuffed, {});
out.noticeDurability = {
  stateNoticeCount: stuffed.notices.length,
  obsNoticeCount: stuffedObs.notices?.length ?? 0,
  lodStillVisible: JSON.stringify(stuffedObs.notices ?? []).includes(GRID_LOD_NOTICE_CODE),
};

out.toolRegistryLODTools = (await import('/workspace/farmer-bench/src/farmbench/tools/registry.ts')).TOOL_REGISTRY
  .map((t: any) => t.name)
  .filter((n: string) => /lod|grid|memory|estimate/i.test(n));

console.log(JSON.stringify(out, null, 2));
