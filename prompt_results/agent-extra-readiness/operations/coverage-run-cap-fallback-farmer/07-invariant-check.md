# 07 — Invariant check

**Question:** does `assertCoverageInvariants` hold after each zone commit?

## What the code says

`assertCoverageInvariants` (`src/farmbench/engine/scheduler/work-orders.ts:1491`)
enforces:

- `0 ≤ doneAcres ≤ order.acres`;
- `progressPct === doneAcres / order.acres * 100`;
- `doneRuns.length ≤ WORK_ORDER_MASK_RUN_CAP` (512);
- every run is an integer, non-empty rectangle with `r0 ≥ 0`, `r1 > r0`,
  `c0 ≥ 0`, `c1 > c0`, `r1/c1 ≤ 100,000`, run area ≤ 100,000 and total run
  cells ≤ 100,000;
- runs are lexicographically sorted by `(r0, c0)` and **no run overlaps any
  earlier run** (including a narrow run nested inside a wider earlier one);
- every `zoneProgress` value is in `[0, 100]`.

Live call sites:

- `advanceWorkOrder` calls it before returning every advanced order
  (`work-orders.ts:1363`);
- the state invariant hub's `work order coverage` domain calls it for every
  order with coverage (`src/farmbench/engine/state/invariants.ts:232-247`);
- `runScheduler` calls `assertStateInvariants(next)` at the end of each pass
  (`src/farmbench/engine/scheduler/index.ts:1598`), and `applyEffects` calls it
  after any effect batch (`src/farmbench/engine/effects.ts:108-119`). So a zone
  commit inside the scheduler is covered by the per-tick invariant check even
  though `commitZone` itself only flips the commit bit.

## What the fixed-seed probe shows

- `probe-01`: `invariantError: null` after advancing at `cellM` 1, 5 and 10,
  including the cell-cap permille fallback.
- `probe-02`: a completed cell-capped order (`maskDetail: 'cell-cap'`,
  `doneRuns: 2`, both zones committed) survived the full scheduler/state
  invariant check.
- `probe-03`: hand-built tampered states are rejected both directly and through
  `assertStateInvariants`:

  ```
  overlapping.directError  = "coverage runs must be sorted and non-overlapping"
  overlapping.stateError   = "work order WO-T coverage is invalid: coverage runs must be sorted and non-overlapping"
  tooMany.directError      = "coverage runs exceed the run cap"
  tooMany.stateError       = "work order WO-T coverage is invalid: coverage runs exceed the run cap"
  ```

## Verdict

**Works.** Coverage invariants are enforced on every advance and on every
scheduled pass, and they hold across the cell-cap fallback and zone commits.
The only gap is observability: the agent-facing tools do not publish a per-order
`coverageInvariants: 'pass'|'fail'` verdict, although the web/UI observation
layer computes one (`src/_elysia/app/src/sessions/observation.ts:9294-9321`);
a passing engine check is otherwise invisible to the agent.

## Fix

1. Surface `coverageInvariants` / `coverageRuns` on the agent-facing work-order
   observation (same fields the UI already computes) so the agent can confirm
   the check rather than infer it.
2. Add a regression test for the *advance* path (not just direct calls):
   advance a cell-capped order and a full resolution order and assert
   `assertCoverageInvariants` passes on the returned order and on the
   post-state.

## Evidence

- `source-verified`: `src/farmbench/engine/scheduler/work-orders.ts:1363`,
  `:1491-1558`; `src/farmbench/engine/state/invariants.ts:232-247`;
  `src/farmbench/engine/scheduler/index.ts:1155-1173`, `:1598`;
  `src/farmbench/engine/effects.ts:108-119`.
- `runtime-probed`: `probes/probe-01-caps-boundaries.seed1.out`,
  `probes/probe-02-dispatcher-cap-order.seed1.out`,
  `probes/probe-03-invariant-enforcement.seed1.out`.

