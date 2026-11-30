# Gate 08 — Valued and refused correctly

Structure, asset and product outlets consume the same condition, spoilage, safety and grade truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Auction gate | Condition-priced settlement | src/farmbench/engine/machinery.ts#auctionSettlement |
| Resale curve | No caller-price override | src/farmbench/engine/machinery.ts#resaleValueAtCondition |
| Bin spoilage | Same factor at market | src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor |
| Fuel exit gate | Contaminated/grade refusal exists | src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate |
| Collateral zero | Contaminated diesel pledges zero | src/farmbench/engine/fuel-pricing.ts#fuelLotCollateralValueCents |
| Fuel quality stamp | Machine fuel-quality writer | src/farmbench/engine/machinery.ts#stampMachineFuelQuality |
| Storage entry | Unauthorized entry refused | src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry |
| Fire cleanup idem | Once-per-fire invariant | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Grade mismatch | Summer fuel cold-start refusal | src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate |
| MISSING — outlet wiring | No traced sale/burn/collateral caller of exit gate | MISSING — live outlet caller |

Verdict: Partially functional — gates exist as helpers; outlet wiring is helper-only (F-12-11).

Evidence class: source-verified
