# 08 — Evidence and settlement

## Question

Does the probe show sorting, preemption and both caps producing the documented behavior in real work-order state, or are the guarantees cosmetic?

## What the evidence shows

Every guarantee in the lens produced a real state mutation — not a notice-only result:

| Mechanism | Real state effect observed | Evidence class |
|---|---|---|
| `sortWorkOrders` | deterministic reordering of a live queue; `runScheduler` dispatches only the highest-priority queued order | runtime-probed + source-verified |
| `preemptForHigherPriority` | active priority-1 order → `queued` with `machineId: null`, `operatorId: null`, `stale: true`, `doneAcres`/`doneRuns` preserved; incoming priority-9 order active; subsequent ticks complete it | runtime-probed + source-verified |
| `rasterizeOrderCoverage` | fresh mask each advance at 1/5/10 m; `doneRuns` recomputed from `zoneProgress`; no double-count on second advance | runtime-probed |
| Run cap 512 | 7,919 encoded runs → `maskDetail: "run-cap"`, permille bands, `WORK_ORDER_MASK_FALLBACK_NOTE` in `onNote`, `doneAcres` still acres-exact | runtime-probed |
| Cell cap 100,000 | 40-acre order at `cellM=1` → `coverageGridForOrder` `null`, `maskDetail: "cell-cap"`, `WORK_ORDER_MASK_FALLBACK` notice, `coverageNote: {unavailable, cell-cap, 100000}`, `doneAcres` still exact | runtime-probed (dispatcher) |
| `assertCoverageInvariants` | accepts both run shapes, rejects unsorted/overlap/out-of-range/over-cap/progress mismatch | runtime-probed |

## Where the settlement is only partly observable

1. **The run-cap fallback cannot be produced by the public tools on seed 1.** Field `F-001` has 2 persisted zones, so tool-created orders produce ≤ ~2 runs; the run cap is a helper-level bound only. The cell cap *is* reachable (40-acre whole field at `cellM = 1`), and the live probe produced both the notice and the observation `coverageNote`.
2. **`coverageNote` and notices exist while the order is in flight.** `get_observation` filters terminal orders; a completed cap order's `maskDetail` is only readable through `get_work_orders`, and the notice remains in `state.notices` (retained by `get_notices`).
3. **`verify_field`'s `advanceWorkOrder` calls do not pass an `onNote` sink** (`src/farmbench/tools/registry/scheduler.ts` L863 and L904), so a cap fallback on those paths updates `maskDetail` but emits no `WORK_ORDER_MASK_FALLBACK` notice. The live scheduler dispatch loop does pass the sink (`src/farmbench/engine/scheduler/index.ts` L1137–1145).
4. **Field geometry is not used by default.** The mask is a square synthesized from acres, not the real 200 m × 809 m field; `coverageGeometryFromFieldEnabled` has no live caller. This is documented in `lat.md/spatial-internals.md#Coverage masks` rather than hidden.

## Year-scale limitation

A live 365-day agent season is not feasible in this environment (the dispatcher round/phase loop costs ~10 s+ per simulated day before tool rounds; the probe scripts alone take ~15–20 s for a handful of phases). This audit therefore uses:

- fixed-seed `--seed 1` probes (short horizons, committed in `probes/`),
- the live seeded state and scheduler/runner paths for every stage, and
- source verification of the year-scale seam (`createRun({seed:'1'})`, `runScheduler`, `createSchedulerSystem`, `runTick`).

The committed reference-year artifacts under `docs/reference/` record year-scale outcomes but not per-order mask/sort events; no year-scale claim is made for the coverage-cap paths beyond what the short probes and source trace prove.

## Verdict for this stage

**Pass with the caveats above.** Sorting, preemption and both mask caps are live and mutate real work-order state. The guarantees are not cosmetic, though the run cap is not reachable through ordinary tool play on the shipped 2-zone field, the cap notice is not emitted on the `verify_field` advance path, and the observation surface omits `cellM`/`doneRuns`.

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out`
- `probes/probe-dispatcher.seed1.ts` → `.out`
- `tests/unit/engine/work-orders-zones.test.ts`, `tests/unit/engine/queue-discipline.test.ts`, `tests/unit/engine/enh-slice-19.test.ts`, `tests/unit/engine/coverage-mask-note.test.ts` (50 tests pass on commit `412ab859d`).

