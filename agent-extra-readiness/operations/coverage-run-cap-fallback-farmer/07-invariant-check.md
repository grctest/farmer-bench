# Stage 7 — Invariant check

## Question

Does `assertCoverageInvariants` hold after each zone commit, and does it actually check what the docs claim?

## Intended contract

`lat.md/scheduler.md#Coverage encoding and zone commits:23`: "`assertCoverageInvariants` checks that runs are sorted and non-overlapping", progress is acres-exact. `lat.md/invariants.md#Invariant hub` says one fail-fast gate runs on every validated tick; `lat.md/simulation.md#Farm state and invariants` says invariants run on every tick and snapshot read.

## Observed (seed 1)

`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants:997-1052` does enforce: `doneAcres ∈ [0, orderAcres]`, `progressPct == doneAcres/orderAcres*100` (±1e-6), run coordinate validity (integer, non-empty, `c1 ≤ MAX_COVERAGE_COLS`), lexicographic ordering `(r0,c0)` and same-row non-overlap, and zone progress ∈ [0,100]. Probes confirm it passes on both paths: `probe-mask.out#cellCapNote.invariantOk:true` and on true-mask multi-zone orders (`tests/unit/engine/work-orders-zones.test.ts:600,629`).

Call sites, however, are narrower than the doc:

- `assertCoverageInvariants` is called only inside `advanceWorkOrder` (`:826` on the zero-hours early return and `:910` just before the state is returned). It is **not** called after `commitZone` in the scheduler: `src/farmbench/engine/scheduler/index.ts:447-459` loops `applyZoneCompletion(...)` then `commitZone(committed, zoneId)` with no invariant call. `commitZone` itself (`work-orders.ts:963-975`) only stamps a bit, so the invariant still *happens* to hold — but there is no post-commit check as the prompt's stage 7 asks.
- The one semantic cross-check that would verify mask↔acres agreement is discarded: `work-orders.ts:874-877` computes `const impliedAcres = workedFraction(mask) * order.acres;` then `void impliedAcres;`. The adjacent comment claims the mask is "cross-checked via `workedFraction` within one-cell epsilon" — it is not. A wrong mask that still produces sorted, non-overlapping runs would pass every live invariant.
- `assertCoverageInvariants` is not called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (the per-tick hub), so coverage is only checked when an order is advanced, not on every tick/snapshot read as `lat.md/simulation.md#Farm state and invariants` implies.

## What works

- Structural invariants are correct and hold on both true-mask and permille-band paths; the fallback order in `probe-mask.out#cellCapNote` satisfies them.
- Progress math is acres-exact, so the `progressPct == doneAcres/acres*100` invariant is meaningful.

## What is broken / missing

- F3: the semantic cross-check is dead code (`void impliedAcres`); "coverage invariants hold" is only a structural claim.
- F3: no invariant check after zone commit and not in the global hub — a tampered/corrupt `doneRuns` that stays sorted is invisible to the tick gate.

## Fix

Replace `void impliedAcres;` with an assertion against the one-cell tolerance; call `assertCoverageInvariants(committed)` after `commitZone` in `scheduler/index.ts:459`; register a per-order coverage check in `assertStateInvariants` so snapshots/ticks re-validate it. Add a probe that corrupts `doneRuns` while keeping them sorted and asserts the check fires.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts:826,860-894,910,874-877,963-975,997-1052`; `src/farmbench/engine/scheduler/index.ts:447-459`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `tests/unit/engine/work-orders-zones.test.ts:600,629,682`; probe `probe-mask.out#cellCapNote.invariantOk`; `lat.md/scheduler.md:19-23`, `lat.md/invariants.md:7-11`, `lat.md/simulation.md:25-29`.
