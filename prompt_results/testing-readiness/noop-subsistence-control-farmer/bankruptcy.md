# Bankruptcy

Checks whether a do-nothing farm reaches a terminal state and whether `bankruptcyReason` is consistent across dispatcher, snapshots and scoring.

## Documented intent
- `lat.md/finance.md` (bankruptcy), `lat.md/scoring.md` (terminal outcomes and bankruptcy check).

## Current source
- A single shared bankruptcy predicate is used by the dispatcher boundary (`BOUNDARY_RESULT_CODES` contains `BANKRUPT`), scoring and snapshot paths. `[source-verified]` (`tool-codes.ts:84`; `engine/scoring.ts`, `runner/dispatcher.ts`).
- The published no-op reference result is a completed, non-positive year rather than a forced bankruptcy. `[committed-artifact]` (`docs/reference/scripted-year-baseline.json`, all seeds `profitable:false`).

## Finding
None reproduced. The terminal-state consistency mechanism is shared. `[source-verified]`.

## Verdict
**Pass** (consistency); a no-op year is loss-making without necessarily hitting bankruptcy.
