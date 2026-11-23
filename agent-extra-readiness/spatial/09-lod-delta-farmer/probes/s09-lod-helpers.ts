import {
  DEFAULT_MAX_GRID_MB,
  decideLOD,
  enforceLOD,
  estimateGridMB,
  lodBriefingWarning,
} from '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/lod.ts';
import { GRID_ESTIMATE_LAYERS } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const out: Record<string, unknown> = {};
const L = GRID_ESTIMATE_LAYERS;
out.constants = { DEFAULT_MAX_GRID_MB, GRID_ESTIMATE_LAYERS: L, LAYER_BYTES: 4 };

out.estimateGridMB = {
  cells161800_layers27_mb: estimateGridMB(161800, 27),
  cells1000000_layers27_mb: estimateGridMB(1000000, 27),
  cells10000000_layers27_mb: estimateGridMB(10000000, 27),
  pastCap_cells: 10000000,
  pastCap_exceeds: estimateGridMB(10000000, 27) > DEFAULT_MAX_GRID_MB,
};

function dec(base1mCells: number, requestedCellM: 1 | 5 | 10, maxGridMB = DEFAULT_MAX_GRID_MB) {
  const d = decideLOD({ base1mCells, layers: 27, requestedCellM, maxGridMB });
  return {
    base1mCells, requestedCellM, maxGridMB,
    cellM: d.cellM, estCells: d.estCells, estMB: Number(d.estMB.toFixed(3)),
    degraded: d.degraded, estMBoverCap: d.estMB > maxGridMB,
    warning: d.warning,
  };
}

out.decideLOD_ladder = [
  dec(161800, 1),                 // default field geometry: 1m fits
  dec(10000000, 1),               // 1m 1080MB -> coarsen to 5m
  dec(200000000, 1),              // 1m 21600MB -> coarsen to 10m
  dec(200000000, 5),              // 5m 864MB -> coarsen to 10m
];

// Top-of-ladder: even 10m cannot fit; does the guard stay silent?
out.topOfLadder_noCap = dec(400000000, 10);

out.enforce_and_briefing = (() => {
  const enforced = enforceLOD({ base1mCells: 10000000, layers: 27, requestedCellM: 1, maxGridMB: 256 });
  return {
    mustWarn: enforced.mustWarn,
    briefingWarningEqualsDecisionWarning: lodBriefingWarning(enforced.decision) === enforced.briefingWarning,
    briefingWarning: enforced.briefingWarning,
  };
})();

out.nonDegraded_warningNull = (() => {
  const d = decideLOD({ base1mCells: 161800, layers: 27, requestedCellM: 1, maxGridMB: 256 });
  return { degraded: d.degraded, warning: d.warning };
})();

console.log(JSON.stringify(out, null, 2));
