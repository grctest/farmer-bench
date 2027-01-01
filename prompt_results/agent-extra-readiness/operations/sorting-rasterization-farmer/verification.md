# Verification

Re-derived on 2026-12-29 from commit `412ab859d` (current `src/` and `lat.md/` tree).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | file/symbol read and live-caller chain resolved in this tree | all prompt anchors, helpers, doc claims |
| `runtime-probed` | fixed-seed `--seed 1` probe script with committed `.out` under `probes/` | sort, preemption, rasterization, both caps, invariants, live dispatcher |
| `unit-test` | repo tests executed in this audit | `work-orders-zones`, `queue-discipline`, `enh-slice-19`, `coverage-mask-note` (50 pass) |
| `committed-artifact` | pre-existing reference record | discussed in `08-evidence-settlement.md`; no per-order mask/sort claim made from it |

## Source anchors (prompt §4)

| Anchor | Present | Exported | Occurrences in `src/` | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` (L1595) | yes | yes | 11 | `scheduler/index.ts#runScheduler` (L745), `#selectNextQueuedOrder` (L1767), `#resumeWeatherPausedOrders` (L1757/1792/1894); `scheduler/carry-over.ts#sortPausedOrdersForResume` (L514); public re-exports |
| `.../work-orders.ts#preemptForHigherPriority` (L1682) | yes | yes | 3 | `scheduler/index.ts#runScheduler` (L1324) → `#preemptQueuedOrder` (L1699) |
| `.../work-orders.ts#rasterizeOrderCoverage` (L1054) | yes | yes | 2 | `#advanceWorkOrder` (L1296) |
| `.../work-orders.ts#coverageGridForOrder` (L966) | yes | yes | 6 | `#advanceWorkOrder` (L1282/1283); tests |
| `.../work-orders.ts#WORK_ORDER_MASK_RUN_CAP` (L935) | yes | yes | 7 | `#advanceWorkOrder` (L1319), `#workOrderCoverageNote` (L1473), tests |
| `.../work-orders.ts#WORK_ORDER_MASK_CELL_CAP` (L932) | yes | yes | 13 | `#coverageGridForOrder` (L1012), `#advanceWorkOrder` (L1337), `#assertCoverageInvariants` (L1526/1532/1536) |
| `.../work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` (L945) | yes | yes | 2 | `#noteMaskFallback` (L958) → `#advanceWorkOrder`; tests |
| `.../work-orders.ts#assertCoverageInvariants` (L1491) | yes | yes | 7 | `#advanceWorkOrder` (L1222/1363), `state/invariants.ts` (L239), `_elysia/.../observation.ts` (L9297) |
| `.../work-orders.ts#selectNextQueuedOrder` (L1767) | yes | yes | 3 | `scheduler/index.ts#runScheduler` (L1256) |
| `.../work-orders.ts#workOrderCoverageNote` (L1459) | yes | yes | 4 | `engine/observe-views.ts#workOrderCoverageSlice` (L3030) |

No cited symbol has zero callers beyond its own declaration, and none is exported into the public API surface without a live caller (the helpers are internal module exports consumed by tests and the scheduler).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Scheduling loop` | yes |
| `lat.md/scheduler.md#Coverage and zones` | yes |
| `lat.md/scheduler.md#Coverage encoding and zone commits` | yes |
| `lat.md/scheduler.md#Work orders` | yes |
| `lat.md/scheduler.md#Carry-over and resume` | yes |
| `lat.md/spatial-internals.md#Cell addressing and hashing` | yes |
| `lat.md/spatial-internals.md#Coverage masks` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |

## Dispatcher / export probes (`--seed 1`, short horizon)

Commands (run from the repo root, Bun 1.5.0 in this container):

```sh
bun run prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-sorting-rasterization.seed1.ts \
  > prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-sorting-rasterization.seed1.out
bun run prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-dispatcher.seed1.ts \
  > prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-dispatcher.seed1.out
```

| Probe | What it proves | Result |
|---|---|---|
| `probe-sorting-rasterization.seed1.ts` | `sortWorkOrders` determinism/tie-breaks/enterprise interleave; `preemptForHigherPriority`; `rasterizeOrderCoverage` at 1/5/10 m; 512-run fallback; 100,000-cell boundary + fallback; invariants rejection matrix | all expected values matched; see `.out` |
| `probe-dispatcher.seed1.ts` | public-tool orientation keys; `start_work_order` priority/dueDay behaviour; live 40-acre `cellM=1` cell-cap fallback + notice; 20-acre `cellM=1` / 40-acre `cellM=5` full masks; live priority dispatch; live preemption | `cell-cap` notice + `coverageNote` observed; high-priority dispatch and preemption confirmed |

Key numbers:

- sort: `[WO-2, WO-1, WO-3, WO-4, WO-5]` → `[WO-3, WO-1, WO-2, WO-4, WO-5]`; reversed input identical.
- preemption: `WO-LOW` → `queued`, `machineId: null`, `operatorId: null`, `stale: true`, coverage kept (`doneAcres 20`).
- raster: cellM 1 → 81,225 cells / 5.0526 implied acres; 5 → 3,249 / 5.2632; 10 → 841 / 5.5172; 0 cells outside prefix; recompute == stored.
- run cap: 7,919 runs → `run-cap`; 200-zone cellM 5 control → 389 runs, `full`.
- cell cap: 24.67 ac → 99,856 cells (grid); 24.68 ac → `null`; 40-acre cellM 1 → `cell-cap`, `161874 cells over cap` notice.
- invariants: all rejection cases returned the expected `RangeError` messages.

## Unit tests

```sh
bun test tests/unit/engine/work-orders-zones.test.ts tests/unit/engine/queue-discipline.test.ts \
  tests/unit/engine/enh-slice-19.test.ts tests/unit/engine/coverage-mask-note.test.ts
```

Result: 50 pass, 0 fail (212 `expect()` calls).

## Year-scale limitation

A full 365-day live dispatcher year is impractical in this environment (~10 s+ per simulated day before tool rounds; the short probes alone take 15–20 s). This audit therefore does **not** claim a fresh 365-day live probe. Year-scale evidence is limited to:

- the seeded opening state (`createRun({ seed: '1' })`), which is the same state the 365-day season starts from;
- live scheduler/system ticks (`runScheduler`, `createSchedulerSystem`, `runTick`) exercised for short horizons;
- source verification of the year-scale seam;
- the committed reference artifacts under `docs/reference/` (outcome/NAV/hash only — no per-order mask/sort events asserted).

Nothing in this report claims that the caps or sorting behave differently across 1,460 ticks than in the short probes; the code paths are tick-independent.

## Summary

- Anchors checked: 10; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Probes: 2 scripts, 2 committed outputs; fixed seed 1.
- Findings: 1 Medium tool-surface (F-01), 1 Medium reachability (F-02), 4 Low (F-03..F-06), 1 Info (F-07).


## Post-implementation verification (current tree)

Run after the implementation edits on top of commit `cd853ab7b`.

### Targeted tests

```sh
bun test tests/unit/engine/coverage-run-cap.test.ts
# 9 pass, 0 fail (27 expect calls)

bun test tests/unit/engine/work-orders-zones.test.ts
# 24 pass, 0 fail (152 expect calls)

bun test tests/unit/engine/shared-scheduler-arbiter.test.ts
# 6 pass, 0 fail (28 expect calls)
```

### Formatting / types

```sh
bunx biome check --write src/farmbench/engine/observe-views.ts src/farmbench/engine/observe.ts \
  src/farmbench/engine/scheduler/work-orders.ts src/farmbench/tools/registry/scheduler.ts \
  src/farmbench/tools/input-schema-fallbacks.ts tests/unit/engine/coverage-run-cap.test.ts \
  tests/unit/engine/work-orders-zones.test.ts
# fixed 3 files; remaining 8 warnings pre-existing
```

### lat.md

```sh
lat check
# exits 1 with 300 pre-existing repository-wide lat errors (unresolved test @lat anchors and
# over-long leading paragraphs in unrelated files); the scheduler.md edit added a normal
# prose paragraph inside an existing section and introduced no new resolution failure.
```

### Probe re-runs (fresh evidence attempt)

```sh
bun run prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-sorting-rasterization.seed1.ts
# exit 1: the probe's intentionally invalid cellM=7 fixture is now rejected by the stricter
# assertCoverageInvariants (expected in the current tree); original .out left untouched.

bun run prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer/probes/probe-dispatcher.seed1.ts
# exit 1 at get_work_orders after end_phase: pre-existing unrelated invariant violation
# "[advanced systems] supply-shock record SS-0-shock-seed-shortage is invalid".
# Reproduced without any coverage/polygon arguments, so it is not caused by this work.
# Fresh targeted tests cover the fixed behaviors instead.
```
