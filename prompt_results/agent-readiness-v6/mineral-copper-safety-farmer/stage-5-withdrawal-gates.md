# Stage 5 - Withdrawal and sale gates

Does copper withdrawal persist in ticks/days and block every live-animal and product outlet through the authoritative gate, with correct herd-level vs cohort/individual codes and an observable release path?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Outlet | Engine | Persisted | Code | Release | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Per-head withdrawal | every live-animal outlet via `livestockSaleGate` -> `saleGateForHerd` | `(withdrawalUntilYearIndex)*1460 + (withdrawalUntilDay)*4` vs current tick | `individuals[].withdrawalUntil*` | `WITHDRAWAL_ACTIVE` (all dosed), `COHORT_MIXED_WITHDRAWAL` (some) | clock passes the day | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | source-verified |
| Group treatment | every outlet via `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` | treatment withdrawal ticks | `herd.treatments` | `WITHDRAWAL_BLOCKED` | clock passes | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining` | source-verified |
| Product outlets | `sell_product` | `livestockResidueTest` + `livestockLotWithdrawalBlock` (+ `matchingWithdrawalActive`) | lots, herd | `RESIDUE_REJECTED`, `TRACEABILITY_INCOMPLETE`, `WITHDRAWAL_ACTIVE` | clock | `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/livestock-sale-gate.ts#livestockResidueTest` | source-verified |
| Duration | - | `COPPER_TOXICITY_WITHDRAWAL_DAYS` = 28 -> 112 ticks | - | - | - | `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS` | source-verified |
| Attribution cap | - | `attributionCapped`, `attributionCapHead: 100` | `herd.copperAttributionCapped` | no code change | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |

## Assessment

Withdrawal is persisted in day/tick form and honoured by the one shared gate that every outlet calls, with distinct herd-level and mixed-cohort codes and a clock-based release. The gap is F1: above the 100-head cap, individual detail leaves uncapped head unstamped, so the gate's mixed code lets them sell during the withdrawal window; the attribution is disclosed but not blocked.
