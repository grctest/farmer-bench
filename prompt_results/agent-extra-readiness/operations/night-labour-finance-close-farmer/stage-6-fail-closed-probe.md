# Stage 6 - Fail-closed probe

Inject unreviewed critical delegation; does payroll/scoring block rather than silently change?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Delegation + payroll engine paths. |
| Registration/availability | `advanceDelegationNight`, `failedReviewWithholdingCents`, `settleWorkerPay` are all live. |
| Handler | A critical unreviewed overdue task becomes `failed`; its pay is withheld; a notice names `verify_task`. |
| Engine mutation | Task failed; worker pay withheld and escrowed. |
| Scheduler/Night caller | Labour Night pass. |
| Persisted state/invariants | `withheldPayCents` backed by an unreviewed failed task. |
| Observation/alert | Notice plus pre-Night backlog alert. |
| Ledger/NAV | Withheld pay stays off the wages-payable liability. |
| Source symbol | `src/farmbench/engine/labor-system.ts:623-638`, `927-951`; `src/farmbench/engine/delegation.ts:420-503`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

The first Night blocks correctly rather than silently paying. The probe was not executed at runtime (no dispatcher run authorized), but source shows the exact chain. The weakness is on the following Nights: the block is not re-applied because the task is no longer "just failed" (F16-1). So "block rather than silently change" holds on night one and decays after.

This stage is partially functional.
