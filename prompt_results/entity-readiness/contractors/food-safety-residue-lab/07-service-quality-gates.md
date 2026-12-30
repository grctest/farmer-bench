# Stage 7 — Service quality and gates

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_food_safety_status`, `get_residue_status`, `apiarySaleBlocked`. |
| Reachable | Pass | All reads are `phase:'*'`; hive/honey gates are reached through `sell_product`, `sell_direct`, neighbour and apiary tools. |
| Executed | Pass | `apiarySaleBlocked` reads `chemicalResidueViolation` and `honeyWithdrawalUntilTick` (`food-safety.ts:1060`); every honey outlet calls `honeyTradeBlocked`/`apiarySaleBlocked`. |
| Effective | Partial | Residue/withdrawal/traceability gates read persisted records; but honey sales are rejected `TRACEABILITY_INCOMPLETE` before the apiary gate (LAB-C2), and `RESIDUE_HOLD_ACTIVE` is unregistered (LAB-C1). |
| Observable / recoverable | Partial | `get_food_safety_status` reports `apiary.withdrawalActive` and each lot's `traceable` / `saleBlock`; the honey residue block's recovery tool name is correct (`clear_honey_residue`), but the success reply emits a phantom `enablingTool` (LAB-M4). |
| Settled / durable | Pass | `lotHoldUntilTick` and `chemicalResidueViolation` are persisted and validated (`assertFoodSafetyState`). |
| Repeatable / economical | Partial | Recovery via `clear_honey_residue` is bypassable (LAB-H3). |

## Trace: `residueTestOutcome` inputs

| Input | Derived from | Caller-controllable? |
|---|---|---|
| `withdrawalActive` | `matchingWithdrawalActive` in sale gates; `lotWithdrawalProbe` per lot — but hard-coded `false` in `run_residue_test` | no (lab path wrong) |
| `traceable` | `traceabilityComplete(lot)` | no |
| `persisted` | `lot.residueTestResult` | no |
| `seed` / `lotId` / `productId` | engine context / state | no |

## Gate matrix (every outlet)

| Outlet | Withdrawal | Traceability | Residue | Apiary block |
|---|---|---|---|---|
| `sell_product` (raw livestock) | `livestockLotWithdrawalBlock` + `matchingWithdrawalActive` | `untraceableLots` | `residueTestAcrossLots` | `honeyTradeBlocked` |
| `sell_product` (finished goods) | `finishedGoodSaleGate` | `finishedGoodSaleGate` | indirect through shared gate | n/a |
| `sell_direct` | shared / `sellLivestockProduct` | same | same | `apiarySaleBlocked` |
| neighbour / donation | `sharedOutletLotBlock` (no `withdrawalActive` passed → gap) | `lotConsumptionBlock` | `lotConsumptionBlock` | `apiarySaleBlocked` in `neighbourSaleBlock` |
| insurance / salvage / collateral | `sharedOutletLotBlock` | shared | shared | n/a |

## Findings

- **LAB-C1**, **LAB-C2** (Critical).
- **LAB-M4** (phantom enabling tool) and **LAB-M6** (donation parity).
- **LAB-H3** (honey clearance bypass; see stage 8).
