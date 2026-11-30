# Stage 4 — Per-cut labour and cutter hire — flower budget

Verdict: **Partial**. A bounded, idempotent per-cut labour posting helper now exists but has no caller; cutter hire and per-cut cost attribution to a budget remain absent. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `postFlowerCutLabour` helper live | source-verified | `engine/labor.ts:195-280` | present |
| Helper has no callers | source-verified | grep excluding `labor.ts` | FBE-04 |
| Generic labour/hire mechanics live | source-verified | `dailyLaborCycle`, `settleWorkerPay`, `leaseMachineCostCents` | present |
| No per-cut hire cost line | source-verified | `flower-enterprise.ts#costCents:119` | FBE-04 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | no tool calls `postFlowerCutLabour` |
| Exact schema | n/a — helper unwired |
| Registration / availability | none |
| Handler | helper validates employed worker, shift cap, hours per acre |
| Engine mutation | posts `labor`/`accounts_payable` balanced pair and stores `flowerCutLabour` posting |
| Scheduler/Night caller | none |
| Persisted state / invariants | `extendedSystems.flowerCutLabour.postings`, key `cropId:year:cut` |
| Observation / alert | none from helper |
| Ledger / NAV settlement | one posting per cut when called |
| Exact source symbols | `postFlowerCutLabour`, `flowerCutPostingKey`, `dailyLaborCycle` |
| Evidence class | source-verified |

## Findings raised here
FBE-04 revised (Medium, source-verified, open): wire `postFlowerCutLabour` from crop-completion/work-order binding and add per-cut hire cost; helper alone is not a loop.
