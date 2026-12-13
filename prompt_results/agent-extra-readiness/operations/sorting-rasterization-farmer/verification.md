# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/05-sorting-rasterization-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/`.
- Declared setup: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/spatial-internals.md#Cell addressing and hashing`.
- Traced the symbols through source: `engine/scheduler/work-orders.ts` (`sortWorkOrders`, `selectNextQueuedOrder`, `preemptForHigherPriority`, `coverageGridForOrder`, `rasterizeOrderCoverage`, `encodeMaskRuns`, `permilleBandsForProgress`, `advanceWorkOrder`, `assertCoverageInvariants`, `commitZone`, `workOrderCoverageView`, cap constants), `engine/scheduler/index.ts` (dispatch loop, preemption caller, fallback-note wiring, zone commits), `engine/scheduler/carry-over.ts`, `engine/spatial/grid.ts#createGridRef`, `engine/observe.ts`/`observe-views.ts`, `tools/registry/observe.ts`, `tools/registry/scheduler.ts`, and `runner/phase-advance.ts`/`dispatcher.ts` for terminal-status views.
- Read relevant unit-test intent (not executed): `tests/unit/engine/enh-slice-19.test.ts`, `tests/unit/engine/work-orders-zones.test.ts`, `tests/unit/engine/p2-capacity-night-controls.test.ts`.

## What was NOT done (and why)

- **No probe script and no runtime probes.** The prompt asks the persona to drive exported scheduler symbols from a `bun` probe; the batch rules forbid runtime probes, so it was skipped. All runtime behavior is marked not re-probed, and no fabricated observations are recorded.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Sorting deterministic, priority-descending, live callers | Verified in source |
| Preemption pauses, marks stale, releases bindings | Verified in source |
| Rasterization recomputes per advance, no double count | Verified in source |
| Run cap 512 -> note + permille bands | Verified in source |
| Cell cap 100,000 -> null + advance note | Verified in source |
| `cellM = 1` alone never triggers fallback | **False above ~24.71 acres** - `FB-05-02` |
| `MAX_COVERAGE_COLS` enforced | **No** - `FB-05-01` |
| Sorted/non-overlapping run invariants | Verified in source |
| Durable fallback observability | **No** - `FB-05-03` |
| Probe evidence of all of the above | **Not run** (batch rules) |

## Limits

Source reading cannot prove runtime behavior, and the explicitly requested probe was not run. The cap arithmetic (cells = acres x 4046.8564224 / cellM^2) is derived from the constants and the square-grid synthesis; real field geometry changes exact counts but not the order of magnitude. Sorting/preemption/cap behavior was derived from pure functions and their callers, not observed in a live session.
