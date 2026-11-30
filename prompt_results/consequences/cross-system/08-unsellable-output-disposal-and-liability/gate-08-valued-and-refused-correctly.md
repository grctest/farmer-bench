# Gate 08 — Valued and refused correctly

Gate 8 requires that donation, neighbour, processing, insurance and collateral consume the same hold, residue, soundness and withdrawal truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Consumption2 | Consumption block refuses held and unsound lots | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Outlet parity2 | Shared-outlet block enforces parity across gift and sale | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Animal gate | Animal sale gate refuses withdrawal and quarantine | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Evasion | Evasion fines punish unreported moves | `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` |
| Processor2 | Processor acceptance refuses downgraded carcasses | `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Apiary | Apiary sale block re-checks withdrawal at sale | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Head once | Already-removed guard prevents double head mint | `src/farmbench/engine/livestock-value.ts#headAlreadyRemovedFromLot` |
| Provenance | Processed-lot provenance ties finished goods to source | `src/farmbench/engine/livestock-value.ts#processedLotProvenance` |
| Claim gate | Claim payout caps and refuses uncovered output | `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` |
| PP key | Prevented-planting key enforces exactly-once recovery | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` |

Verdict: Pass

Evidence class: source-verified
