# One-metre-grid farmer — readiness audit index

Scope: one narrow systems lens — **does a 1 m raster grid allocate, tick 1460 times, and degrade visibly past the coverage cell-mask cap?** The audit adopts a fixed-seed (`--seed 1`) persona that enables `realism_v1` with `--cellM 1`, drives the public dispatcher/tool surface, and checks whether grid geometry, allocation, per-cell addressing, tick cadence, coverage fallback, and degradation are live, observable, and functionally connected to settlement. It does not audit varieties, grain trading, livestock, LOD coarsening policy, snapshot replay, herd sharding, home life, or succession.

## Probe setup

All observed results were produced by actually running the repository through its public APIs and CLI with `bun` (`export PATH="/workspace/.tools:$PATH"`, because the default `bun` in PATH is broken). Every probe used `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-04` and `--seed 1`; no live model provider was invoked. Probe scripts were kept outside the repository under `/workspace/.tools/sp04-*.ts` with matching `.out` transcripts, so `src/`, `tests/`, and `lat.md/` were never modified. `bun run farmbench smoke --seed 1` passed first (`smoke_completed`, 4 phases, state hash `e4f7b0d0…`), confirming repaired `node_modules`. During the run `src/farmbench/engine/observe.ts` was edited externally by a concurrent process; no probe failed to parse, orientation probes were re-run against the final tree, and no source mirror was needed.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Toolchain | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, hash `e4f7b0d0…` |
| Orientation / geometry / addressing | `bun /workspace/.tools/sp04-orientation.ts` | `standard`: no `gridRef`, no zones, `gridTickEnabled:false`; `realism_v1`+`cellM:1`: `gridRef.cellM:1`, `200×809` cells, 1 zone, enabled; engine geometry `161,800` cells / `52` chunks (`CHUNK_CELLS:64`); identical `(row,col)` across two chunk layouts gives identical `cellRngIndex`; `get_grid_status` OK but `liveGrid:null` before first tick; 427 tools incl. `get_grid_status`, `get_zone_detail`, `get_zone_alerts` |
| Per-phase tick | `bun /workspace/.tools/sp04-ticks.ts` (8 × `end_phase`) | one grid stat per tick, `cellM:1`, `161,800` cells, 52 chunks; moisture changed M/A/E (`139.35 → 138.70 mm`); Night on fallow field `dirtyClosed:0`; checksum stayed `72709aeb`; `8,431 ms` for 8 ticks |
| Full 1 m season | `bun /workspace/.tools/sp04-season.ts` (365 × `advance_one_day`) | did **not** complete within the 600,000 ms cap (no output) |
| Fixed-seed year (standard) | `bun run farmbench run --seed 1` | `steps:1460`, `finalHash:8a648f99…`, `navCents:19359296`, ~3.2 s |
| Coverage cap | `bun /workspace/.tools/sp04-cap.ts` | 40 ac @ 1 m = `161,874` cells > `WORK_ORDER_MASK_CELL_CAP 100,000`; `coverageGridForOrder → null`; permille `doneRuns [{r0:0,r1:1,c0:0,c1:100}]`, `progressPct:100`, `isOrderCoverageComplete:true`; note emitted only with an explicit `onNote` sink; identical state without it; live dispatcher showed 0 mask notices |
| LOD degradation | `bun /workspace/.tools/sp04-lod.ts` (`maxGridMB:1`) | `GRID_LOD_DOWNGRADE` notice, `cellM 1→5`, warning visible in observation and `liveGrid.cellM:5`; snapshot record with 18 layers and checksum `454b0a20` |
| Schemas / observation | `bun /workspace/.tools/sp04-schema.ts`, `sp04-obsmatch*.ts` | grid/zone tools use the broad generated fallback schema (`cursor`, `limit`, `fieldId`, `zoneId` present); observation field view has **no** `gridRef`/raster fields; the only "grid" string came from the prior tool call in the transcript |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about grid existence, cell size, and ruleset gating before relying on cells.
2. [Geometry](02-geometry.md) — `createGridRef`, `CHUNK_CELLS`, and the expected 1 m raster/chunk count.
3. [Allocation](03-allocation.md) — `allocFieldGrid` live callers and when rasters actually appear.
4. [Deterministic addressing](04-deterministic-addressing.md) — `cellRngIndex` stability across chunk layouts and layer salts.
5. [Tick cadence](05-tick-cadence.md) — `gridTickEnabled`, `GRID_TICKS_PER_YEAR`, and one grid step per phase.
6. [Coverage cap](06-coverage-cap.md) — `WORK_ORDER_MASK_CELL_CAP`, the permille fallback, and its visibility.
7. [Visible degradation](07-visible-degradation.md) — LOD notice path vs the silent mask fallback.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day evidence, snapshots, and whether the grid changes settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — at 1 m the canonical 40-acre field always exceeds `WORK_ORDER_MASK_CELL_CAP`; the true cell-mask path is unreachable and the fallback note is silently dropped by both live callers, so an agent sees 100% permille coverage with no degradation signal.
2. **High** — grid rasters are a parallel truth: M/A/E and Night close mutate run-scoped rasters, but no production settlement, yield, or NAV consumer reads them, so the 1 m mechanic is cosmetic for scoring.
3. **High** — a 1 m 40-acre season cannot be driven end-to-end in a practical probe window (8 phases took 8.4 s; the 1460-tick probe exceeded 10 minutes), blocking full-season observable evidence.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file plus root `README.md`. Primary anchors: `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/simulation.md#Tick ordering` / `#Phase clock`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/tools.md#Observations`, `lat.md/catalog.md#Run configuration`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/persistence-formats.md#Grid snapshots`, `lat.md/design-decisions.md#Realism behind data presence`.
