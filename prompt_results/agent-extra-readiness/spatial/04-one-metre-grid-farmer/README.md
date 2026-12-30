# The one-metre-grid farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md` against the
current tree, fixed seed `1`. The lens is narrow: **is the 1 m grid allocated,
ticked 1,460 times and visibly degraded past the mask cap, end to end through
the public tool surface?**

## Verdict

**Partially ready — the 1 m grid is live, ticks four times a day and the mask
cap degrades visibly; the coverage mask resolution and geometry, and two
published run-config seams, do not follow the 1 m grid.**

- **Live and correct:** `allocFieldGrid` allocates an 18-layer 161,800-cell
  raster on the first grid tick (probe 2), `applyGridTickToState` runs from the
  agronomy tick in every phase (probe 2: morning/afternoon/evening/night,
  checksum `811c9dc5 → c0730ab2`, replay-identical), `GRID_TICKS_PER_YEAR` is
  1,460 (probe 2), and `cellRngIndex` is stable across chunk layouts and
  distinct per layer salt (probe 2).
- **Cap fallback is real and visible:** a zoned 1 m order on the 40-acre F-001
  (161,800 cells) returns `coverageGridForOrder === null`, advances via permille
  bands, stamps `coverage.maskDetail = 'cell-cap'`, emits a
  `WORK_ORDER_MASK_FALLBACK` notice, and the observation carries
  `coverageNote: {mapState:'unavailable', reason:'cell-cap', capValue:100000}`
  (probe 3).
- **Broken / missing for an agent:** the default work-order coverage cell size
  is 10 m, not the field's 1 m grid (`planForZoneRequest` defaults `cellM` to
  10); the mask grid is a synthetic square derived from `order.acres`, never the
  field's 200×809 geometry; `coverageGeometryFromFieldEnabled` and
  `polygonCoverageMaskingEnabled` have zero live callers; `spatial.cellM` is
  recorded in the run config but ignored when the opening grid is built; the
  docs claim `gridTickEnabled` gates on `standard`, which the code never does;
  and `maskDetail: 'cell-cap'` is reported as `mapState: 'unavailable'` although
  it degrades to the same permille bands as `run-cap` (`'simplified'`).

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` dispatcher / engine probes in
  `probes/`. Short (1-day) runs, plus source + committed full-year artifacts for
  year-scale evidence; a 1,460-tick dispatcher year is not run (≈3.4 s/tick
  here, see `verification.md`).
- `source-verified` — file/symbol reads and live-caller greps in `src/`.
- `doc-verified` — `lat.md` and root `README.md` as required by the prompt.

## Report contents

- [verification.md](verification.md) — method, probes, sources, limitations
- [01-orientation.md](01-orientation.md) — what the agent sees about the grid
- [02-geometry.md](02-geometry.md) — `createGridRef`, `CHUNK_CELLS`, cells
- [03-allocation.md](03-allocation.md) — `allocFieldGrid` and live callers
- [04-deterministic-addressing.md](04-deterministic-addressing.md) — `cellRngIndex`
- [05-tick-cadence.md](05-tick-cadence.md) — `gridTickEnabled`, 1,460 ticks
- [06-coverage-cap.md](06-coverage-cap.md) — 1 m pass past `WORK_ORDER_MASK_CELL_CAP`
- [07-visible-degradation.md](07-visible-degradation.md) — how the agent sees it
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings + fixes

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | `get_grid_status` exposes `gridRef` (cellM 1, 200×809, chunkCells 64); observation and `get_field_status` expose no grid; `liveGrid` is null before the first tick; ruleset `realism_v1` |
| `probes/probe-02-allocation-tick.seed1.ts` | Raster allocated on first tick (18 layers × 161,800 cells); 4-phase cadence; checksum changes and replays; `cellRngIndex` stable across chunk layouts and distinct per salt |
| `probes/probe-03-coverage-cap.seed1.ts` | 1 m zoned order over the cap → `cell-cap` fallback, logger notice, `coverageNote` in observation; 5 m / 10 m / one-zone stay `full` |
| `probes/probe-04-grid-observability.seed1.ts` | `get_grid_status.liveGrid` after a day (moisture, zone strips, cache, LOD); `gridQuality` empty on a fallow field; observation does not carry grid quality |

Run any probe with `bun <path>`; each `.out` file is the captured stdout of the run.
