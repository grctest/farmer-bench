# Stage 5 - Repeatability

Verdict: **Not established** for a full replay; the source supports non-destructive failure and stable invariants.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| History is bounded to four seasons, so a corn-soy-corn-soy sequence survives intact | source-verified | `src/farmbench/engine/field-history.ts:48`; invariant cap `src/farmbench/engine/state/invariants-extra.ts:2147-2154` |
| Missing history is tolerated: `yearsSince` is null and no penalty is applied | source-verified | `field-history.ts:120-132`, `:186-196` |
| Out-of-order/duplicate years are impossible in persisted state | source-verified | `invariants-extra.ts:2150-2170` (sorted, unique years) |
| Strict rotation failure is non-destructive | source-verified | `registry-work-order-planting.ts:1457-1480` returns a code without mutation |
| The continuous-corn ladder saturates at four-plus years | source-verified | `yield.ts:341-355` |
| A second corn-to-soybean cycle re-runs the same helpers | source-verified | same symbols, history-driven |
| A fixed-seed 365-day double-cycle run reaches terminal state | **not established** | no run executed |

## Complete trace

- **Public tools**: planting and harvest workflows.
- **Handler -> engine**: history and yield helpers as above.
- **Scheduler/Night caller**: scheduler completes orders across years.
- **Persisted state and invariants**: history rows and soil pools survive the year boundary by construction (`FieldState` is persisted); invariants re-run each tick.
- **Observation/alert**: field readouts.
- **Ledger/NAV settlement**: yield and legume credit flow into inventory value and future fertility.

## Notes

A source-level replay (corn Y -> soybean Y+1 -> corn Y+2 -> soybean Y+3) keeps four rows; after that the oldest row drops but the last four still describe the rotation. The continuous-corn count can only overcount if the current year row already exists when yield is read; source order shows it does not. No runtime replay was performed.
