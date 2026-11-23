# Stage 8 — Evidence and settlement

## Question

Do the probes show sorting, preemption and both caps producing documented behavior in real work-order state, or are the guarantees cosmetic? Does anything change settlement or a profitable year?

## Intended contract (docs)

`lat.md/scheduler.md#Work scheduling:3` — work orders are the single mutation path for field/livestock operations; `#Capacity:27-29` — the scheduler consumes real capacity; `lat.md/simulation.md#Tick ordering:15-17` — one choke point runs every tick then checks invariants; `lat.md/scheduler.md#Coverage encoding and zone commits:23` — "progress is acres-exact" and zone commits scale effects by covered fraction.

## What works (real state mutation observed)

- **A full fixed-seed season runs.** `bun run farmbench run --seed 1` completed `1460` ticks with `finalHash 8a648f99…`, `navCents 19359296`; `bun run farmbench smoke --seed 1` completed 4 phases. The scheduler passes (`index.ts#createSchedulerSystem` in canonical order) ran without an invariant failure.
- **Sorting mutates dispatch.** `sortWorkOrders` is live at `index.ts:303,766,795,853` and `selectNextQueuedOrder` at `index.ts:517`; the probe confirmed deterministic priority-descending, enterprise-fair order that reaches the dispatch chooser.
- **Preemption mutates state** (then traps it): probe `C_PREEMPT` shows a real `active → paused_operator` transition with machine/operator released and `stale=true`, flowing from `index.ts:584 → preemptQueuedOrder → preemptForHigherPriority`. The mutation is real; the recovery is not (F1).
- **Both caps produce real encoding changes in work-order state.** Probe `E_RUNCAP` shows `doneRuns` replaced by 100 permille bands after 2574 runs; `F_CELLCAP` shows `cellM=1` switching the same order to permille bands with a cell-count reason; `D_RASTER` shows the mask is recomputed from total progress each advance, so committed cells are not double-counted.
- **Acres-exact settlement is preserved by design:** probe `E_RUNCAP` reports `progressPct=74.990` unchanged across the cap switch, matching the documented "acres-exact progress math unchanged" guarantee.

## What is broken or missing for an AI agent

- The cap subsystem is **cosmetic with respect to settlement**: it changes only `coverage.doneRuns` (an internal encoding), never `progressPct`, `doneAcres`, NAV or any decision — and the one signal that could explain it (`WORK_ORDER_MASK_FALLBACK_NOTE`) is never emitted in production (F2) or surfaced in observation (F5). The agent cannot act on the distinction.
- Preemption is not a cosmetic seam but a destructive one: the displaced order's work is lost with no recovery path (F1), so "urgent work takes resources" is true only at the cost of silently killing lower-priority work.
- The two cap paths are not independently verifiable through the published API: the helpers and constants are internal (F8), and the invariant row bound is incomplete (F6).
- The season evidence is a no-op driver; a zoned/capped work order never appears in that run's state, so the probe — not the season — is the only place these guarantees are exercised. This is allowed by the lens (public surface + exported symbols) but worth stating plainly.

## Fix

Prioritize F1 (restore preempted orders), then F2 + F5 (emit and surface the fallback reason), then F3/F4 (make the cell-cap boundary honest), F6/F7/F8 last. After fixes, extend the `--seed 1` dispatcher probe to assert that a cap crossing emits an agent-visible notice *and* that a preempted order re-dispatches in the same season.

## Evidence citations

`lat.md/scheduler.md#Work scheduling:3`, `#Capacity:27-29`, `#Coverage encoding and zone commits:23`, `lat.md/simulation.md#Tick ordering:15-17`; `src/farmbench/engine/scheduler/index.ts:438,517,584`, `work-orders.ts#advanceWorkOrder:793`, `#sortWorkOrders:1087`, `#preemptForHigherPriority:1158`; probes `bun run farmbench smoke --seed 1`, `bun run farmbench run --seed 1`, `D_RASTER`, `E_RUNCAP`, `F_CELLCAP`, `C_PREEMPT`, `J_TOOL_RECOVER`. Findings F1, F2, F5, F8.
