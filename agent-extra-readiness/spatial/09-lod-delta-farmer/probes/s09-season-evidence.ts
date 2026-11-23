import { createRun, stateHash } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { advanceSessionPhase } from '/workspace/farmer-bench/src/farmbench/runner/phase-advance.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import {
  lastGridTickStats,
  GRID_LOD_NOTICE_CODE,
  resetGridTickStore,
} from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const out: Record<string, unknown> = {};

function season(cellM: 1 | 10, ticks: number, oversized: boolean, label: string) {
  resetGridTickStore();
  return (async () => {
    let run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM } });
    if (oversized) {
      run = { ...run, state: { ...run.state, fields: run.state.fields.map((f: any) => f.id === 'F-001' ? { ...f, widthM: 1600, lengthM: 1600 } : f) } };
    }
    const sess: any = createSession(run);
    let lodNoticeSeen = 0;
    let dayOfFirstNotice: number | null = null;
    let sampledDegraded = 0;
    for (let i = 0; i < ticks; i++) {
      run = advanceSessionPhase(sess, run, 'end_phase');
      const hits = run.state.notices.filter((n: any) => n.code === GRID_LOD_NOTICE_CODE);
      if (hits.length > 0) {
        lodNoticeSeen = Math.max(lodNoticeSeen, hits.length);
        if (dayOfFirstNotice === null) dayOfFirstNotice = hits[0].day;
      }
      if (i < 4 || i === ticks - 1) {
        if (lastGridTickStats().some((s: any) => s.lodDegraded)) sampledDegraded += 1;
      }
    }
    const obs: any = buildObservation(run.state, {});
    out[label] = {
      cellM, ticks, oversized,
      finalClock: { yearIndex: run.state.clock.yearIndex, day: run.state.clock.day, phase: run.state.clock.phase, ticks: run.state.clock.ticks },
      finalStateHash: stateHash(run.state),
      lodNoticeSeenInState: lodNoticeSeen,
      dayOfFirstNotice,
      sampledTicksWithDegradedStats: sampledDegraded,
      lodVisibleInEndObservation: JSON.stringify(obs.notices ?? []).includes(GRID_LOD_NOTICE_CODE),
      finalStatsSample: (() => { const s = lastGridTickStats()[0]; return s ? { cellM: s.cellM, lodDegraded: s.lodDegraded, cells: s.cells } : null; })(),
    };
  })();
}

await season(10, 1460, false, 'full-year-default-c10');
await season(1, 12, true, 'short-oversized-c1');
console.log(JSON.stringify(out, null, 2));
