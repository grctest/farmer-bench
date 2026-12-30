# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Treatment path (`manage_livestock action:treat`, `manage_dairy action:treat_mastitis`), lot producers (`harvestApiaryHoney`, `collect_eggs`, milk tank) and sale tools are registered and readable. |
| Reachable | Pass | Treatment tools update the same `treatment.startedTick`/`withdrawalTicks` clock the lab gate reads. |
| Executed | Pass | `treatLivestock` appends a treatment record (`registry-livestock-husbandry.ts:1134`); `animal-care.ts:2204` posts milk-discard withdrawal; `harvestApiaryHoney` stamps `lotHoldUntilTick` from `honeyWithdrawalUntilTick`. |
| Effective | Partial | Lab gate honours treatment records and lot holds; no hidden labour/machine dependency in `run_residue_test`. But raw milk donation is not withdrawal-gated (LAB-M6), and honey lot lineage is missing (LAB-C2). |
| Observable / recoverable | Partial | `get_food_safety_status` and observation `herds[].withdrawal` / `withdrawalClocks` show the clock; `herdDetailView` copies it; however, lab fee is not quoted (LAB-M3). |
| Settled / durable | Pass | Treatment and lot state are persisted; `assertFoodSafetyState` validates `lotHoldUntilTick` and `residueTestResult`. |
| Repeatable / economical | Partial | A new treatment re-arms the clock; a second sale re-evaluates the persisted result. |

## Dependencies checked

| Dependency | Does the lab read it? | Live? |
|---|---|---|
| Herd `treatments[]` (withdrawal clock) | yes (`herdWithdrawalActive`, `matchingWithdrawalActive`, `lotWithdrawalClock`) | yes |
| Lot `residueTestResult` / `residueTestRetests` | yes | yes |
| Lot lineage (`origin`, `sourceHerdId`, `processedFromLotId`, `seedLotId`, `harvestReport`) | yes (`lotSourceHerdIds`, `traceabilityComplete`) | yes, but honey lots have none (LAB-C2) |
| Colony `honeyWithdrawalUntilTick` / `chemicalResidueViolation` | yes (`apiarySaleBlocked`) | yes; harvest ignores the residue flag (LAB-H3) |
| Work orders / machine capacity / labour | no | correctly out of the lab gate |
| Equipment / staff | no | correctly out of the lab gate |

## Findings

- **LAB-C2**, **LAB-H3**, **LAB-M6**, **LAB-M3**.
