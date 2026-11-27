# Stage 3 — Rasterization

## Question

Does the scheduler rasterize field operations into encoded coverage runs on a real, bounded grid?

## Intended contract

`lat.md/scheduler.md#Coverage and zones` says `rasterizeOrderCoverage` builds masks bounded by the cell cap and `commitZone` locks zones; `lat.md/spatial-internals.md#Coverage masks` names `rasterizePasses`/`workedFraction`; `lat.md/scheduler.md#Coverage encoding and zone commits` says masks are RLE-encoded with permille-band fallback above a cap.

## Observed (seed 1)

The live rasterization chain is real and wired:

`src/farmbench/engine/scheduler/index.ts#runScheduler:432-440` computes `productiveHours` (machine condition × slip × owner factor) and calls `advanceWorkOrder(order, productiveHours, completedClock.ticks)`. Inside `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder:793-912`:

1. acres-exact `doneAcres`/`zoneProgress` fill zones in order (`:824-859`);
2. `coverageGridForOrder(order)` returns a `GridRef` or `null` (`:866`);
3. if non-null, `rasterizeOrderCoverage(grid, zones, zoneProgress, acres)` rasterizes one cell-wide pass per column through `rasterizePasses` (`:695-729`, `src/farmbench/engine/spatial/coverage.ts#rasterizePasses`);
4. `encodeMaskRuns(grid, mask)` merges vertically adjacent equal-span rows into `CoverageRun[]` (`:732-763`);
5. `doneRuns` is stored on `coverage` (`:897-903`).

The seed-1 dispatcher probe drove `WO-001` (40 acres, `cellM:1`, over cap) through 4 phases: `progressPct 86.4`, `doneRuns [{r0:0,r1:1,c0:0,c1:86}]`. That run is a **permille-band fallback** row (`r0 = zone index`, `c1 = round(percent)`), not a true cell-mask run — confirming the over-cap path is taken on the live scheduler path.

For under-cap grids the true path works: the mask sweep (`probe-mask.out`) shows e.g. `cellM:10, 320 acres → cols 114, rows 114, cells 12996`, `cellM:5, 320 acres → 228×228, 51984 cells`. `encodeMaskRuns` produces sorted, non-overlapping runs (asserted by `assertCoverageInvariants`).

## What works

- Acreage progress is authoritative and exact (`doneAcres`, `zoneProgress`, `progressPct = doneAcres/orderAcres*100`), so 1-zone ≡ legacy and pause/resume are idempotent (`:780-823`, `:854-859`).
- True cell masks are produced through the shared `coverage.ts` kernel, and the grid is bounded by the cell cap and `MAX_COVERAGE_COLS`.

## What is broken / missing

- The "true cell mask" is rasterized over a **synthetic square** from acreage, not field geometry (F6) — see stage 2.
- The claimed mask-vs-acres sanity cross-check is dead: `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;` (`work-orders.ts:874-877`). The comment says the mask is "cross-checked via `workedFraction` within one-cell epsilon", but the value is computed and discarded (F3). So rasterization correctness is never verified at runtime.
- The agent cannot see any encoded runs through tools: `get_grid_status` omits `doneRuns` (stage 1, F5).

## Fix

Assert `Math.abs(impliedAcres - doneAcres) <= grid.cols * (order.acres / grid.cells) + ε` instead of `void impliedAcres`, pass real field geometry, and expose `doneRuns` via the tool surface.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts:432-440`; `src/farmbench/engine/scheduler/work-orders.ts:695-763,780-912`; `src/farmbench/engine/spatial/coverage.ts#rasterizePasses`; probe `probe-mask.out` field `sweep`, `probe-dispatcher.out` field `afterPhases`; `lat.md/scheduler.md:13-23`, `lat.md/spatial-internals.md:37-41`.
