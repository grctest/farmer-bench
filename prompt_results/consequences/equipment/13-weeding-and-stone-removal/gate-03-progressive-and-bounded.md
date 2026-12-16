# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | skip weeding through a season; repeat same-mode passes |
| Engine | `soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`; `application-constraints.ts#weedSeedBaseReturn`, `#weedSeedBankEntryAfterControl`, `#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`; `soil-grading.ts#stoneDamageProbability` (0.1/load, cap 0.3), `#stoneBruiseDockagePct` (0.04/load); invariants bound seedbank/resistance/carryover 0..1. |
| Clamps | all 0..1; stone 0..3. |
| Persistence | multi-season. |
| Observation | `weedManagementAlerts` (labelled forecast with `projectionSeasons`). |
| Recovery | re-pass, treatment, rotation |
| Buyer/disposal gate | dockage follows the crop. |
| Ledger/NAV | treatment charge. |
| Exact source symbol | `soil.ts#projectWeedSeedbank` |
| Evidence class | source-verified |

**Verdict: PASS.**
