# Gate 8 - Valued and refused correctly

**Verdict: Partially functional.** Donation, processing, milk, honey, insurance and collateral consume the same persisted hold/residue/soundness truth, and no weaker outlet mints a premium. The herd-withdrawal leg is missing at donation and neighbour sale, and the collateral outlet omits traceability/residue.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | `donate`, `trade_with_neighbour action=sell`, `send_to_processing`, `cull_livestock`, `process_livestock`, `sell_product`, `sell_spot`, `report_crop_loss`, `claim_non_crop_loss`, `record_collateral_pledge`, `sell_forage`. |
| Registration/availability predicate | See gate 1. |
| Handler | `community.ts`, `markets.ts`, `animal-care.ts`, `registry-livestock-sales.ts`, `insurance.ts`, `finance-credit.ts` (collateral), `markets.ts#sell_forage`. |
| Engine mutation | Refusals return before inventory/cash mutation; lawful disposals remove the lot and post cost. |
| Scheduler/Night pass | Limit-order Night fills re-check `lotGradeHoldQuarantineBlock` and `gradedLotSettlementBlock` before settling (`src/farmbench/engine/market-system.ts#limitOrderFillHandling`). |
| Persisted state | The gates read lot grade/hold/quarantine/refusal, herd treatments/quarantine, apiary hold, certification, lien. |
| Observation/alert | Refusal codes with enabling tools; the lot badge `lienSaleStatusForLot` and `get_food_safety_status`. |
| Recovery action | See gate 7. |
| Buyer/disposal gate | `lotConsumptionBlock`/`sharedOutletLotBlock`, `livestockSaleGate`, `milkOutletBlock`, `honeyTradeBlocked`, `gradedLotSaleGate`, `finishedGoodSaleGate`, `insuranceOutletLotDecision`, `collateralOutletLotDecision`. |
| Ledger/NAV settlement | Refused lots pay zero; disposals post once; no premium posting on a refused path. |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`, `src/farmbench/engine/community.ts#neighbourSaleBlock`, `#donationOutletDecision`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`. |
| Evidence class | source-verified. |

## Parity matrix (outlet x truth)

Legend: Y = consumed, - = not consumed, n/a = not applicable.

| Outlet | grade/hold/quarantine | traceability | residue seed/result | herd withdrawal | apiary hold | lien | source |
|---|---|---|---|---|---|---|---|
| Donation (`donate`) | Y | Y (default require) | Y when seed present | **-** | Y for honey | not read | `donationOutletDecision`, `lotConsumptionBlock` |
| Neighbour sale | Y | Y for residue-tested products | Y when seed present | **-** | Y for honey | Y (spot settle) | `neighbourSaleBlock` |
| Milk (processor and 6 alternates) | Y | Y | Y | Y (`checkLivestockSaleAllowed`) | n/a | n/a | `milkOutletBlock` |
| Honey (`sell_product`, spot, contract, neighbour) | Y via lot hold | Y | Y | n/a (colony clock) | Y | Y where cash settles | `honeyTradeBlocked`, `apiarySaleBlocked` |
| Livestock product (`sell_product`) | quarantine/feed assay | Y (lineage block) | Y | Y for lineage products | n/a | Y | `lotFoodSafetyBlock`, `livestockLotWithdrawalBlock` |
| Live animal / cull / processing | n/a | certificate | n/a | Y | n/a | n/a | `livestockSaleGate` |
| Processor delivery | welfare/weight/slot | n/a | withdrawal | Y | n/a | n/a | `processorDeliveryAcceptance` + `livestockSaleGate` |
| Insurance claim on a lot | Y | Y | Y | - | - | n/a | `insuranceOutletLotDecision` |
| Collateral pledge | Y | **-** | **-** | - | - | Y | `collateralOutletLotDecision` |
| Forced-sale channel | Y | Y | Y | - | - | Y | `disposeRefusedLotForForcedSale` |
| Forage sale | Y | per residue set | Y | - | - | Y | `sell_forage` |

## Gaps

**G-08a (High) - donation and neighbour sale do not consume herd treatment withdrawal.** `src/farmbench/tools/registry/community.ts` calls `lotConsumptionBlock(lot, clock, { seed })` with no `withdrawalActive`, and `sharedOutletLotBlock` only prices withdrawal when its caller passes it. A stored eggs/milk/meat lot produced before a treatment can therefore be donated, or sold to a neighbour, while its source herd is inside withdrawal - the same lot is deterministically refused at `sell_product` by `livestockLotWithdrawalBlock` and at milk sale by `checkLivestockSaleAllowed`. Recorded as F-08-01.

**G-08b (Low) - collateral reads the narrow gate.** `collateralOutletLotDecision` uses `lotGradeHoldQuarantineBlock` only; it does not run the residue test or require traceability, so an untraceable or residue-suspect lot can still back a pledge at book value. Recorded inside F-08-06.

**G-08c (Info) - the seven-outlet vocabulary is wider than the live set.** `feed_diversion`, `custom_slaughter` and `salvage` have no lot-moving caller; only the advisory `resolveDroughtOutlets` projects them. Not counted as implemented consequences.
