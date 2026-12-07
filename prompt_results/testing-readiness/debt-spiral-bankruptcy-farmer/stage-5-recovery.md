# Stage 5: Recovery

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Repay line | `finance.ts#repayOperatingLine` (319) | source-verified | Guarded |
| Covenant cure clears step-up | `lender.ts#checkLenderCovenants` (988-998) | source-verified | Guarded |
| Counters reset | `lending-night.ts:189-194` | source-verified | Guarded |
| Terminal gate is a live predicate | `scoring.ts#bankruptcyReason` (1516) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `repay_operating_line`, `pay_off_lien`, `release_lien`.
- **Registration/availability**: normal.
- **Handler**: repayment reduces line debt and cash.
- **Engine mutation**: a zero-breach year resets `lender_spread_step_up_pts` to 0; `negativeCashDays`/`insolventDays` reset when cash/NAV recover.
- **Scheduler/Night caller**: `covenantsNight`.
- **Persisted state/invariants**: counters are derived each Night, not sticky.
- **Observation/alert**: cleared spread step-up.
- **Ledger/NAV**: repayment posts a balanced entry.
- **Source symbol file:line**: `src/farmbench/engine/lender.ts:988-998`; `src/farmbench/engine/finance/lending-night.ts:189-194`.
- **Evidence class**: source-verified.

If the run is already terminal, `bankruptcyReason` keeps returning a reason and non-read tools stay blocked; recovery is only possible before the terminal state. Runtime not re-probed.
