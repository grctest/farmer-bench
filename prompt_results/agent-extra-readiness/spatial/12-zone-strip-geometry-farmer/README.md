# Zone-strip-geometry farmer — readiness audit index

Scope: one narrow systems lens — **does uneven zone acreage become correct, non-overlapping, headland-safe cell strips that an agent can see and that settle honestly through a 365-day realism run?** The audit adopts a profit-seeking agent under `--seed 1`, inspects the public tool surface, traces `zoneStripsForField` through its live callers, and runs direct/geometry and dispatcher probes. It does not audit broad farm profitability, LOD coarsening, shard parity, or delta codecs except where strip geometry directly changes them. No live model provider was invoked.

## Probe setup

All results below were produced by actual command/probe runs with `export PATH="/workspace/.tools:$PATH"` (workspace `bun` is broken; installed 1.4.4) and `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-12`. No report number was hand-authored. `farmbench smoke --seed 1` accepts only `--seed`, so the persona step "configure uneven zone acreage under smoke" is not reachable through the public CLI; uneven zones were instead installed on a seed-1 `realism_v1` opening state and driven through `createRun → createSession → invokeTool` (the same dispatcher path a model uses). Probe scripts live in `/workspace/.tools/sp12-*.ts` with outputs in `/workspace/.tools/sp12-*.out`. `src/` was not edited. The 1 m 365-day run exceeded a 420 s ceiling, so the full-year probe used `--cellM 10`; all geometry probes used `--seed 1`.

| Probe | Command | Observed |
|---|---|---|
| Environment verify | `bun run farmbench smoke --seed 1` | exit 0; `phasesAdvanced: 4`, `stateHash e4f7b0d0…` |
| Requested unit probe A | `bun test tests/unit/engine/crop-zones.test.ts` | 12 pass / 0 fail |
| Requested unit probe B | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass / 0 fail (8246 expects); only 50/50 strip case at lines 709–730 |
| Geometry (seed 1) | `sp12-strips.ts` (100×100 grid) | 70/30 → 70/30 rows; 70/20 → last zone 30 rows, headland helper 10, uncovered rows 0; single 70/100 zone → 100 rows, headland helper 30, uncovered 0; tiny-last 50/0.001 → last zone 50 rows / 5000 cells; `zoneMean([])` → `RangeError: zone covers no grid cells` |
| Dispatcher (seed 1) | `sp12-dispatcher.ts` (realism_v1, cellM 1) | opening F-001 = 40 ac, single zone Z-01; `get_grid_status` keys only `cellM, checksum, moistureMm, zoneMoistureMm`; tiny-first zone → `ok:false`, `HARNESS_ERROR` |
| Night close (seed 1) | `sp12-night.ts` (realism_v1, cellM 10, corn stand, 70/30) | Night `qDayByZone {Z-70:0, Z-30:0}`, `nutrientQByZone {1,1}` in diagnostics only; mutating `qDay` 1→0.25 leaves snapshot checksum `a45d8d6c` unchanged |
| Rollup neutrality (seed 1) | `sp12-rollup.ts` | zone A quality 0.5 @90 ac, empty zone B @10 ac → `field: 0.55` (skew +0.05) |
| Field-vs-grid contradiction | `sp12-fieldstatus.ts` | 40 ac field, zones 28 + 8 → `headlandAcres: 4` reported by `get_field_status`, while `get_grid_status` shows zero headland rows |
| 365-day season | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` | exit 0; `steps: 1460`, `navCents: 10710290`, `finalHash 50b0897f…`; no-op driver carries no crop, so no Night strip close occurs |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent sees about zones, grid dimensions, and strip row ranges before it acts.
2. [Proportional mapping](02-proportional-mapping.md) — 70/30 acres → row counts, and where mapping stops being proportional.
3. [Last-zone remainder](03-last-zone-remainder.md) — remainder assignment, dropped vs duplicated cells, and the tiny-last-zone case.
4. [Headland exclusion](04-headland-exclusion.md) — what happens when zone acres < field acres.
5. [Zero-row neutrality](05-zero-row-neutrality.md) — squeezed zones, empty strips, rollups, and the `HARNESS_ERROR` crash.
6. [Cell addressing](06-cell-addressing.md) — `row * cols + col` indexing and what the checksum actually covers.
7. [Live caller](07-live-caller.md) — strip builder callers, Night close, zone means, and published helpers with no caller.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day observability and whether geometry changes any decision.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `zoneStripsForField` gives the last zone *all* remaining rows regardless of acreage: headland rows are absorbed and a 0.001-acre zone receives 5,000 cells (50% of a 100×100 field).
2. **Critical** — a squeezed (zero-row) zone makes `get_grid_status` throw `RangeError: zone covers no grid cells`, surfaced as `HARNESS_ERROR` through the public dispatcher after `--seed 1`.
3. **High** — `get_grid_status` never exposes strip row ranges, covered-cell counts, or headland exclusions, so mis-weighted geometry is invisible before `end_phase`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/spatial-realism.md#Field zones`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-internals.md#Cell addressing and hashing`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/simulation.md#Phase clock`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/scheduler.md#Coverage encoding and zone commits`.
