# Gate 7 — Recoverable at real cost

Feed, treatment, requeen, split, reposition, clean storage, and withdrawal waits are reachable, bounded, and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Paid `manage_bees` feed, mite-treatment, requeen, split, move, and clean-store actions | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` |
| Registration/availability predicate | Treatment respects withdrawal days; split requires queenright, 10000 population, 50 health, 5 kg syrup, season | `src/farmbench/engine/apiary-gates.ts#splitGate`; `src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT` |
| Handler | One posting per action; duplicate completions cannot double-post | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Engine mutation | Recovery gains bounded; unplanned moves cost health via move stress | `src/farmbench/engine/bees.ts#hiveMoveStress` |
| Scheduler/Night caller | Night tick applies recovery before the next damage accrual; no free full restore | `src/farmbench/engine/bees.ts#updateColony` |
| Persisted state | Health, population, mite, queen, syrup, taint, and withdrawal retain residual damage | `src/farmbench/engine/bees.ts#ColonyState` |
| Observation/alert | Split-ready and winter-risk bands confirm bounded recovery without erasing history | `src/farmbench/engine/bees.ts#deriveSplitReady`; `src/farmbench/engine/bees.ts#deriveWinterRisk` |
| Recovery action | Smoke-taint mitigation removes 25% per clean-store; withdrawal must still be waited out | `src/farmbench/engine/bees.ts#SMOKE_TAINT_MITIGATION_PCT` |
| Buyer/disposal gate | Recovered lots still grade through the same persisted truth | `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` |
| Ledger/NAV settlement | Feed, dose, and labor costs post once; retries cannot double-heal | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass
Evidence class: source-verified
