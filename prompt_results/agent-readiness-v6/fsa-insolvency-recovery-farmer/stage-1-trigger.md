# Stage 1 - Trigger

Verdict: **Fully functional**.

Goal: insolvency is reached through documented cash and payable conditions, never a caller claim.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Authority | `src/farmbench/engine/scoring.ts#bankruptcyReason` - first applicable reason in fixed order | source-verified |
| Reasons | `loan_default` (`scoring.ts:1779`), `payment_failure_cascade` (`:1782`), `insolvent` at `insolventDays >= 3` (`:1784-1785`), `persistent_negative_cash` at `negativeCashDays >= 5` with debt at the operating line (`:1790-1792`) | source-verified |
| Counters | `insolventDays`/`negativeCashDays` maintained by the Night lending pass (`src/farmbench/engine/finance/lending-night.ts#covenantsNight`) | source-verified |
| Insolvency test | `isInsolvent` (`src/farmbench/engine/fsa.ts:189`) with a 20% debt-to-asset threshold (`thresholdBps = 2000`) and rejection of negative/non-finite balances | source-verified |
| Observation | `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1770`) publishes the reason while freezing nothing; alerts and NAV read the same reason | source-verified |
| Caller authority | no tool accepts a bankruptcy flag | source-visible |

## Gate Results

All applicable gates pass: the trigger is derived from persisted finance state with one authority shared by snapshots, dispatcher and scoring.

No findings at this stage.
