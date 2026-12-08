# Verification - coverage-run-cap-fallback farmer

## Fixed setup

- Seed: 42; current ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed**.

## What was verified (source-verified)

- `WORK_ORDER_MASK_RUN_CAP = 512`, `WORK_ORDER_MASK_CELL_CAP = 100_000`, `MAX_COVERAGE_COLS = 316`, fixed `WORK_ORDER_MASK_FALLBACK_NOTE` (`src/farmbench/engine/scheduler/work-orders.ts`, 875-888).
- Run cap triggers permille bands with a note (1256-1262); cell cap triggers permille bands with a note in the live `advanceWorkOrder` else branch (1263-1271); `coverageGridForOrder` itself returns null silently (957).
- The note reaches the effect stream (`src/farmbench/engine/scheduler/index.ts`, 1038-1052).
- `assertCoverageInvariants` is called at `work-orders.ts` 1165, 1292 and `engine/state/invariants.ts` 168; only `c1` is bounded (1410).
- Order coverage view exposes `doneRuns` but no fallback flag (`work-orders.ts`, 1360-1376).

## What was NOT verified

- No order was advanced to either cap at runtime.
- The effect/notice stream was not observed for a real fallback.
- No 365-day run was executed.

## Search queries used

- `WORK_ORDER_MASK_RUN_CAP|WORK_ORDER_MASK_CELL_CAP|WORK_ORDER_MASK_FALLBACK_NOTE|assertCoverageInvariants` over `src/farmbench`.
- `onNote|maskNote|MaskFallback|fallbackNote` over `src/farmbench`.
- `cellM:` over `src/farmbench`.
- `coverageGridForOrder` over `src/farmbench`.

## Evidence summary

| Claim | Class | Source |
|---|---|---|
| Run cap logs fallback | source-verified | work-orders.ts 1257-1259 |
| Cell cap logs fallback at live caller | source-verified | work-orders.ts 1268-1271 |
| Helper null is silent | source-verified | work-orders.ts 957 |
| Note has no permille | source-verified | work-orders.ts 887, 900 |
| Invariants bound only c1 | source-verified | work-orders.ts 1410 |

## Enhancement pass

Re-derived every finding against the current tree; runtime remains **not re-probed**.

- F12-2 re-verified: `MAX_COVERAGE_COLS` is 316 (`work-orders.ts:883-885`), there is no column
  check in `coverageGridForOrder` (`:957`), and `lat.md/scheduler.md:33` still says 100,000.
- F12-3 re-verified: `assertCoverageInvariants` (`work-orders.ts:1379-1413`) bounds only `c1` at
  `:1410`.
- F12-4 re-verified: unsupported `cellM` returns null at `:930-931` and the no-grid branch only
  notes on the cell cap (`:1263-1271`).
- F12-1 corrected: the fallback note is **persisted**, not transient - the `emit` effect goes
  through `applyEffects` into `state.notices` (`effects.ts:165-182`) and observation exposes
  notices (`observe.ts:3255-3257`). Severity drops Medium -> Low; the remaining defect is the
  missing committed permille in the note and the missing per-order fallback flag
  (`work-orders.ts:900,1360-1376`).

Grep/read queries used this pass: `WORK_ORDER_MASK_RUN_CAP|WORK_ORDER_MASK_CELL_CAP|MAX_COVERAGE_COLS`,
`assertCoverageInvariants`, `coverageGridForOrder`, `noteMaskFallback`, `type: 'emit'|applyEffects`;
reads of `engine/scheduler/work-orders.ts`, `engine/scheduler/index.ts`, `engine/effects.ts`,
`engine/observe.ts`, `tools/registry-work-order-zones.ts`.

Evidence-class summary: every claim above is **source-verified** with file:line; none is
runtime-probed, committed-artifact or historical. Counts: 3 confirmed / 1 corrected /
0 invalidated / 0 new.
