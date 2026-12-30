# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show the cap-driven fallback and
held invariants in sealed coverage state, or is it cosmetic?

## What the fixed-seed probes show

`probe-02` uses the public tool surface (`start_work_order` →
`activate_work_order` → `end_phase`) at `seed: '1'` on F-001 (40 acres) with
`zones: ['Z-01','Z-02']`, `cellM: 1`:

- The order is created as `WO-001` with
  `coverage: { cellM: 1, doneRuns: [], doneAcres: 0 }`.
- It is active for two ticks; the scheduler emits
  `WORK_ORDER_MASK_FALLBACK` notices (2, one per advance) with
  `[work-orders] mask cap exceeded; falling back to permille bands: WO-001
  (161874 cells over cap)`.
- It completes at `doneAcres: 40`, `progressPct: 100`, `doneRuns: 2`,
  `maskDetail: 'cell-cap'`, both zones committed.
- The sealed order still carries that coverage truth;
  `get_work_orders` returns `coverage.maskDetail === 'cell-cap'`, and
  `assertCoverageInvariants` / state invariants pass on the completion state.

`probe-04` captures the same lifecycle tick-by-tick:

| step | status | progressPct | maskDetail | observation `coverageNote` | `WORK_ORDER_MASK_FALLBACK` count |
|---|---|---|---|---|---|
| 0 | active | 0 | `null` | `{ mapState: 'unknown' }` | 0 |
| 1 | active | 78.5 | `cell-cap` | `{ mapState: 'unavailable', reason: 'cell-cap', capValue: 100000 }` | 1 |
| 2 | complete | 100 | `cell-cap` | *(order filtered out)* | 2 |

So the fallback is **not purely cosmetic**: the cap changes `doneRuns` from
cell-mask runs to permille bands, persists `maskDetail`, emits a notice, and
drives proportional zone commits (`applyZoneCompletion`, till is a
`ZONE_COMMITTABLE_OPS` member at `src/farmbench/engine/scheduler/zone-commit.ts:13-20`).

## What is not shown

1. **Full 365-day year not completed.** 50 `endPhase` ticks measured 120–132 s
   on this shared host (~2.4 s/tick), projecting to ~1 hour for one 1,460-tick
   crop year; a scripted-year run was started and interrupted. The year
   economics and season-long notice accumulation are therefore **not
   re-probed** in this pass.
2. **Run-cap evidence cannot appear in a year.** As shown in
   `04-run-cap-boundary.md`, no live order can produce more than 2 merged runs,
   so the run-cap fallback never enters any sealed state.
3. **Terminal coverage note is lost from the observation.** `get_observation`
   filters `TERMINAL_WORK_ORDER_STATUSES` (`src/farmbench/engine/observe-views.ts:7334`),
   so at completion the bounded `coverageNote` disappears (`probe-04` step 2).
   The raw `get_work_orders` payload still has `coverage.maskDetail`, but it
   carries `doneRuns` arrays and no bounded `reason`/`capValue`.
4. **Notice repetition.** The same fallback notice is pushed on every advance
   after the cap (2 notices for 2 advances in `probe-02`), so a long order will
   accumulate duplicates rather than a single per-order notice.

## Verdict

**Cap-driven cell fallback and invariants are real and sealed; the 365-day
season claim is only partially verified.** The fallback changes persisted
coverage state and survives completion with invariants holding. The run-cap
branch cannot be observed in any season because it has no live producer, and
the full 365-day replay was not completed in this environment.

## Fix

1. Add a fixed-seed full-year regression probe (in `scripts/` or tests) that
   creates a cell-capped zoned order and asserts the sealed year-end state
   carries `maskDetail: 'cell-cap'`, the expected `doneRuns`, and passing
   invariants.
2. Make the run cap reachable (see `04-run-cap-boundary.md`) before treating
   the run-cap fallback as a season-level guarantee.
3. Keep a bounded `coverageNote` on terminal orders (e.g., a `get_work_order`
   read or an archival projection in `get_work_orders`).
4. Deduplicate `WORK_ORDER_MASK_FALLBACK` notices per order/cap so a long
   order does not spam `get_notices`.

## Evidence

- `runtime-probed`: `probes/probe-02-dispatcher-cap-order.seed1.out`,
  `probes/probe-04-mid-order-observation.seed1.out`.
- `runtime-probed (partial)`: full-year replay unavailable (measured tick cost
  above).
- `source-verified`: `src/farmbench/engine/observe-views.ts:7333-7335`;
  `src/farmbench/engine/scheduler/index.ts:1133-1173`;
  `src/farmbench/engine/scheduler/zone-commit.ts:13-20`.

