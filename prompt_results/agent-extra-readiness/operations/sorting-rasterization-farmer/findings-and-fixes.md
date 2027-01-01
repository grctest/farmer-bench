# Findings and fixes

Re-derived on 2026-12-29 from commit `412ab859d` and fixed-seed `--seed 1` probes. The lens is deterministic order sorting, preemption and the two coverage-mask caps. Every finding below cites a file/symbol with its live-caller chain or a probe observation.

## Verdict

**Pass with caveats.** Sorting, preemption, rasterization, both mask caps and the coverage invariants are live, deterministic and observable in real work-order state. The caveats are tool-surface/reachability issues, not cosmetic guarantees.

## Findings (severity-ranked)

### F-01 (Medium) — `start_work_order` rejects `priority` and silently drops `dueDay`

- **Observed:** `start_work_order` with `priority: 9` → `VALIDATION_ERROR` (`must NOT have additional properties`). `start_work_order` with `dueDay: 5` → `OK` but the created order has `dueDay: null` and no `ignoredArgs` echo.
- **Evidence:** `probes/probe-dispatcher.seed1.out` (`startWorkOrderPriorityArg`, `startWorkOrderDueDayArg`).
- **Source / caller chain:** `src/farmbench/tools/registry/scheduler.ts#start_work_order` (L347) → `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) → `createWorkOrder` (L1311) which never receives `dueDay` or `priority`. `sortWorkOrders` (`src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency`) relies on both keys; only herd work orders set a due day (`src/farmbench/engine/herd-work.ts:349`).
- **Impact for an agent:** the queue key tuple advertised by the scheduler is only half-settable at creation. The agent must call `reorder_work_order` for priority (extra round) and cannot set a due date on a field order at all, so the due-day tie-break is untouchable for crop work.
- **Fix:** in `createOperationWorkOrder`, read an optional integer `priority` (default 0) and optional `dueDay` (1..365) and pass them to `createWorkOrder`, mirroring `createWorkOrder`'s existing `priority`/`dueDay` fields; or, if intentionally unsupported, echo both in `ignoredArgs` and strip `priority`/`dueDay` from the `start_work_order` generated schema so the agent is not misled.

### F-02 (Medium) — 512-run cap is correct but unreachable through the public tool surface

- **Observed:** synthetic 200-zone order at `cellM=1` (40,000 cells) → 7,919 encoded runs → `run-cap` fallback with exact `WORK_ORDER_MASK_FALLBACK_NOTE`; live tool-created 40-acre order at `cellM=1` → 2 runs (hits cell cap instead); 40-acre `cellM=5` → 2 runs (`full`).
- **Evidence:** `probes/probe-sorting-rasterization.seed1.out` (`runCap`, `runCapResolutionControl`); `probes/probe-dispatcher.seed1.out` (`liveDispatch`).
- **Source / caller chain:** `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` resolves zones only from persisted `field.zones`/`field.managementZones` (seed-1 `F-001` has 2 zones: `Z-01`, `Z-02` 20 acres each); `#advanceWorkOrder` (L1319) compares `encoded.length > WORK_ORDER_MASK_RUN_CAP`. With 2 zones the run count is bounded by the small number of progress steps, so ordinary play cannot cross 512.
- **Impact:** the promise "crossing 512 runs falls back" holds in the module, but the benchmark's practical agent cannot exercise it; it reads as an internal safety valve rather than a benchmark mechanic.
- **Fix:** state the reachability bound explicitly in `lat.md/scheduler.md#Coverage encoding and zone commits` ("a 2-zone field yields at most a few runs; the cap guards exotic zone plans"), or if the cap is meant to be exercised in play, make zone count independent of persisted field zones or raise the worked-area/zone scale.

### F-03 (Low) — Observation omits `cellM` and `doneRuns`; cap explanation requires a second read

- **Observed:** `get_observation` work-order keys include `priority`, `zoneProgress`, `doneAcres`, `coverageNote` but not `cellM`, `doneRuns` or `maskDetail`; `get_work_orders` raw records do expose `coverage.{cellM,doneAcres,doneRuns,maskDetail}`.
- **Evidence:** `probes/probe-dispatcher.seed1.out` (`orientation.observationExposesCellM: false`, `rawWorkOrderCoverageKeys`).
- **Source / caller chain:** `src/farmbench/engine/observe-views.ts` builds `WorkOrderObservation` (workOrders map) and spreads `workOrderCoverageSlice` → `coverageNote`; it does not copy `order.coverage.cellM` or `doneRuns`.
- **Impact:** an agent cannot tell a 1 m order from a 10 m order (or how many runs it holds) from its single observation call, and terminal orders are filtered from observation, so a completed cap-fallback order's `maskDetail` is only in `get_work_orders`/notices.
- **Fix:** add `cellM` and a bounded `runCount: order.coverage?.doneRuns.length` to the observation entry (or `coverageNote.cellM`), keeping the note shape bounded.

### F-04 (Low) — `verify_field` advance paths do not pass an `onNote` sink

- **Observed (source):** the live scheduler passes an `onNote` callback that emits `WORK_ORDER_MASK_FALLBACK` (`src/farmbench/engine/scheduler/index.ts` L1137–1145); the two `advanceWorkOrder` calls in `src/farmbench/tools/registry/scheduler.ts` (L863, L904) pass only the order/hours/tick.
- **Impact:** if a verify-created or replant order triggers a cap fallback on those paths, `maskDetail` and `coverageNote` update but no `WORK_ORDER_MASK_FALLBACK` notice is emitted.
- **Fix:** pass the same `(message) => emit notice` callback at both call sites.

### F-05 (Low) — Doc drift: the `MAX_COVERAGE_COLS` column check is gone

- **Observed (source):** `lat.md/scheduler.md#Coverage and zones` says `coverageGridForOrder` returns null when "cells exceed `WORK_ORDER_MASK_CELL_CAP` = 100,000 **or columns exceed `MAX_COVERAGE_COLS` = 100,000**". `coverageGridForOrder` only tests `grid.cells > WORK_ORDER_MASK_CELL_CAP`; `MAX_COVERAGE_COLS` is `Math.floor(sqrt(100000)) = 316` and is only read by the Elysia observation (`src/_elysia/app/src/sessions/observation.ts:8144`), not by the scheduler.
- **Impact:** documentation overstates the guard and gives the wrong constant value in that sentence.
- **Fix:** amend the sentence to "cells > `WORK_ORDER_MASK_CELL_CAP` (100,000); `MAX_COVERAGE_COLS` (316) is a legacy display constant, not an extra bound".

### F-06 (Low) — Doc drift: dispatch order within priority+enterprise ignores the due-day key

- **Observed:** `selectNextQueuedOrder` (`src/farmbench/engine/scheduler/work-orders.ts` L1767) takes `sortWorkOrders(queued)[0]` only for its `(priority, enterprise)`, then returns `longestWaitingQueued` over that subgroup (earliest `createdTick`). Probe: sorted head `WO-3` (due 5) but selector returns `WO-2` (due 10, created 0).
- **Impact:** `lat.md/scheduler.md#Scheduling loop` ("Dispatch order comes from deterministic `sortWorkOrders` priority") is incomplete; a reader may expect the due-day tie-break to control dispatch within an enterprise.
- **Fix:** note the fairness override in the `Scheduling loop` paragraph (as `src/farmbench/engine/scheduler/README.md` already does: "Equal-priority rotation uses the longest-waiting order first").

### F-07 (Info) — Cell-cap notice count is area-derived, not grid-derived

- **Observed:** the 40-acre `cellM=1` note says `161874 cells over cap` (`acres*4046.856 / 1`), while the square grid `gridGeometryFor` would allocate is `ceil(403.9)² = 162,409` cells.
- **Impact:** cosmetic; the boundary is correct. The exact `cellM=1` threshold is `316² = 99,856` cells ≈ 24.675 acres (next side 317² = 100,489 > cap).
- **Fix (optional):** compute `cells` with `gridGeometryFor` in the null branch so the note matches the actual allocation.

## Verified positives (no fix needed)

- `sortWorkOrders`: deterministic, priority-descending across enterprises, `dueDay → createdTick → id` tie-break, input-order independent (`probes/probe-sorting-rasterization.seed1.out#sort`, `#sortTieBreaks`).
- `preemptForHigherPriority`: only lower-priority active holders on the same machine/operator; releases both bindings, marks `stale: true`, preserves coverage; live scheduler path preempts and the replacement finishes (`livePreemption`).
- `rasterizeOrderCoverage`: deterministic recompute at `cellM` 1/5/10, exact worked prefix, no double-count on re-advance (`raster`).
- Run cap and cell cap: exact `WORK_ORDER_MASK_FALLBACK_NOTE`, permille-band `doneRuns`, acres-exact `doneAcres`, `maskDetail` + `coverageNote` published, invariant accepted.
- `assertCoverageInvariants`: accepts sorted disjoint runs and permille bands; rejects unsorted, overlapping, out-of-range, over-run-cap, over-cell-cap, over-acres and progress-mismatch states (`invariants`).

## Probe limitations

- No 365-day live dispatcher year was run (see [verification.md](verification.md) and [08-evidence-settlement.md](08-evidence-settlement.md)); evidence is a short fixed-seed `--seed 1` probe plus the live scheduler paths and source verification.
- The run-cap probe needs a synthetic 200-zone order; it is an exported-helper probe, not a public-tool path.


## Implementation status

All originally flagged findings were implemented and verified against the current tree (`cd853ab7b` plus the implementation edits below).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 `start_work_order` rejects `priority` / drops `dueDay` | Medium | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `start_work_order` schema now declares `priority` and `dueDay`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` validates and forwards both into `createWorkOrder`; `src/farmbench/tools/input-schema-fallbacks.ts` marks `priority`/`dueDay` honoured | `bun test tests/unit/engine/shared-scheduler-arbiter.test.ts` → `start_work_order accepts enterpriseId, domain, priority and dueDay` pass |
| F-02 512-run cap unreachable through public tools | Medium | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts#start_work_order` exposes `coveragePolygon`; `src/farmbench/tools/registry-work-orders.ts#coveragePolygonFromInput` + `createOperationWorkOrder` persist it; `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` clips the mask to the polygon so a complex polygon exceeds the run cap; `src/farmbench/tools/input-schema-fallbacks.ts` allow-lists `coveragePolygon`, `coverage_polygon`, `cellM`, `cell_m` | `bun test tests/unit/engine/coverage-run-cap.test.ts` → `the public start_work_order path can reach the run cap with a coveragePolygon` pass (run-cap 512 notice via public tools) |
| F-03 Observation omits `cellM` / `doneRuns` | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#workOrderCoverageSlice` publishes `cellM` beside `coverageRuns`/`coverageInvariants`; `src/farmbench/engine/observe.ts#WorkOrderObservation` adds `cellM` | `bun test tests/unit/engine/coverage-run-cap.test.ts` → `observation and get_work_orders publish bounded coverage summary` asserts `cellM` |
| F-04 `verify_field` advance paths drop the fallback note | Low | Implemented | `src/farmbench/tools/registry/scheduler.ts` `verify_field` now passes an `onNote` sink to `advanceWorkOrder` and emits any returned note through `applyEffects` as `WORK_ORDER_MASK_FALLBACK` | Source-verified; the verify order carries no `coverage`, so the sink is a guard for future coverage-bearing verify orders |
| F-05 Doc drift: `MAX_COVERAGE_COLS` guard | Low | Implemented and verified | `lat.md/scheduler.md#Coverage and zones` and `lat.md/spatial-internals.md#Coverage masks` already state `MAX_COVERAGE_COLS` no longer constrains run coordinates; `coverageGridForOrder` only tests `grid.cells > WORK_ORDER_MASK_CELL_CAP` | `rg` confirms no stale `columns exceed MAX_COVERAGE_COLS` claim |
| F-06 Doc drift: dispatch selector fairness override | Low | Implemented and verified | `lat.md/scheduler.md#Scheduling loop` now notes `selectNextQueuedOrder` takes the sorted head's `(priority, enterprise)` class then dispatches the longest-waiting order until `STARVATION_WAIT_TICKS` | `lat check` (pre-existing repo-wide errors noted in verification.md) |
| F-07 Cell-cap notice count is area-derived | Info | Implemented and verified | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` now derives the `cell-cap` count from `gridGeometryFor` (using the same geometry hint as `coverageGridForOrder`) | `bun test tests/unit/engine/work-orders-zones.test.ts` → `above the cell cap falls back to permille bands with a note` asserts `162409 cells` |

### Intentional behavior changes

- `get_observation` work-order entries now include `cellM` (bounded number, never the mask run list).
- The `cell-cap` fallback note count now matches the allocated grid (`ceil(width/cellM) * ceil(height/cellM)`) instead of the raw area ratio (`161874 → 162409` for the 40-acre `cellM=1` order).
- `start_work_order` now accepts `coveragePolygon` / `coverage_polygon` from the public tool surface (previously only the engine helper accepted it).
- `verify_field` now threads the mask fallback note sink into its internal advance; existing verify orders have no coverage so their observable output is unchanged.

### Stale-evidence note

The original committed probes were produced on commit `412ab859d`. On the current stricter tree the export probe stops because `assertCoverageInvariants` now rejects the deliberately invalid `cellM = 7` fixture, and the dispatcher probe stops on a pre-existing unrelated `advanced systems` supply-shock invariant violation raised by `get_work_orders` after `end_phase` (reproduced without any coverage/polygon arguments). The original `.out` files are left untouched; fresh regression tests above cover the fixed behavior.
