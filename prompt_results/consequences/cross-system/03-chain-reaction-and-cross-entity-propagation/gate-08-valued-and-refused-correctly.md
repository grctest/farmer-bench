# Gate 8 — Valued and refused correctly

Every sale, processing, donation and collateral outlet must consume the same propagated
truth; a butcher or processor must refuse a diseased, withdrawn or condemned load.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator`, `sell_product`, `cull_livestock`, `process_livestock`, `send_to_processing`, `trade_with_neighbour`, `donate_product`, `report_crop_loss`, `claim_non_crop_loss`, `pledge_collateral`, `dispose_expired_finished_good`, `dispose_contaminated_eggs`, `manage_livestock` (`feed`/`manage_feed_safety`) |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState` (livestock gate on `hasDomain(state,'livestock')`; `sell_product` also for processed goods) |
| Handler | `tools/registry/markets-tool-sell-spot.ts`; `tools/registry/market-channels.ts`; `tools/registry/logistics.ts`; `tools/registry/markets.ts` (`sell_product`, `send_to_processing`); `tools/registry/animal-care.ts` (`cull_livestock`, `process_livestock`); `tools/registry/community.ts` (`trade_with_neighbour`, `donate_product`); `tools/registry/insurance.ts`; `tools/registry/finance-credit.ts` (`pledge_collateral`) |
| Engine mutation | `livestockSaleGate`, `livestockProductGateBlock`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `lotGradeHoldQuarantineBlock`, `effectiveGradeForLot`, `neighbourSaleBlock`, `donationOutletDecision`, `insuranceOutletLotDecision`, `collateralOutletLotDecision`, `gradedLotSaleGate`, `finishedGoodSaleGate`, `lienSaleStatusForLot` |
| Scheduler/Night caller | Sales are interactive; Night uses the same `livestockSaleGate` / `lotConsumptionBlock` readers where applicable |
| Persisted state | `HerdState.disease`/`quarantineUntilDay`/`milkHoldUntilTick`/`treatments`, `InventoryLotState.grade`/`moisturePct`/`wetHoldingHours`/`storageQuality`/`refusalReason`/`residueTestResult`/`quarantined`/`lotHoldUntilTick`, `neighbour.standing`, `ledger` |
| Observation/alert | `get_food_safety_status`, `grainStorageRiskReadout`, `herdDecisionProjection`, `SPRAY_DRIFT_COMPLAINT` |
| Recovery action | `treat`, `dry_batch`, `respond_to_complaint`, `sample_lot`, disposal tools |
| Buyer/disposal gate | see outlet table below |
| Ledger/NAV settlement | `sellSpotLot`, `applyCashLedger`, `postLedgerEntry`, `computeNav`; refused lots go to zero-value disposal at `lotDisposalCostCents` |
| Exact symbols / evidence | per-outlet table below — `source-verified` |

## Outlet × gate matrix

| Outlet | Tool | Gate consumed | Refuses on |
|---|---|---|---|
| Spot crop | `sell_spot` | `lotConsumptionBlock` + `settlementGuard` + `effectiveGradeForLot` + `lienSaleStatusForLot` | hold, residue, traceability, quarantine, refusalReason, lien, unit (bushel-only) |
| Direct crop | `sell_direct` | `lotConsumptionBlock` + `effectiveGradeForLot` + `directDeliveryOutcome` | same, plus standing/delivery outcome |
| Elevator | `haul_load` → `settle_elevator` | same-day `schedule_delivery` booking, `effectiveGradeForLot`, `mycotoxinRiskIndex`, `inspectionDefectReveal`, caller price ignored | severe moisture (`ELEVATOR_REJECTED`), suspended buyer, no booking, lot not hauled |
| Livestock product | `sell_product` | `livestockProductGateBlock` (milk hold + `livestockSaleGate` per herd) + `sharedOutletLotBlock` (processed `finishedGoodSaleGate`) + `livestockLotWithdrawalBlock` | withdrawal, quarantine, disease, clinical-sick, deadstock, milk hold, traceability, residue |
| Live sale / cull / process / send | `cull_livestock`, `process_livestock`, `send_to_processing` | `livestockSaleGate` (same authoritative helper) | all herd-level gates above |
| Neighbour trade | `trade_with_neighbour` | `neighbourSaleBlock` (`sharedOutletLotBlock` + `gradedLotSaleGate` + `finishedGoodSaleGate`) + `communityStandingMultiplier` price | lot-level holds only — **not herd-level** (see gap) |
| Food bank donation | `donate_product` | `donationOutletDecision`/`resolveDonationLot` → `sharedOutletLotBlock` | lot-level only — **not herd-level** |
| Crop insurance | `report_crop_loss` | `insuranceOutletLotDecision` → `sharedOutletLotBlock` (+ `fuelLotOutletGate` for diesel) | lot hold/quarantine/grade; refusal disposes at cost |
| Non-crop insurance | `claim_non_crop_loss` | evidence-backed loss + `sharedOutletLotBlock` | same |
| Collateral | `pledge_collateral` | `resolveCollateralValueCents` → `collateralOutletLotDecision` → `lotGradeHoldQuarantineBlock` + live warehouse receipt | refused lot values zero (`allowed:false`), no pledge |
| Feed diversion | `manage_livestock action:feed` | `feedSafetyAssay`, `assessFeedHazard`, `resolveMaterialVectorExposure` | `contaminated`/copper toxicity refused unless `allowHazard`; then creates a material episode |
| Custom slaughter | `custom_slaughter` outlet type in `SharedConsumptionOutlet` | shared consumption outlet vocabulary | only lot-level via `sharedOutletLotBlock` where wired |
| Salvage | `salvage` outlet type | `sharedOutletLotBlock` | lot-level |

## Caller-attestation handling

- `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` and
  `#callerAttestationIgnoredArgs` echo and discard forged caller attestation args
  (`grade`, `qualityStamp`, `buyer`, health/standstill claims).
- `sell_spot`/`sell_direct`/`settle_elevator` ignore caller `priceCentsPerBu`/`basis`/
  `premium` and report them in `ignoredArgs` (`settle_elevator`).
- `sell_product` ignores caller product-price aliases and `milk`/`honey` grade claims.
- `resolveBinEntrySafety` ignores and echoes caller-attested oxygen/harness/observer values
  (bin entry).
- `quarantine_herd` never shortens an existing `quarantineUntilDay`
  (`Math.max(ordinal + days, herd.quarantineUntilDay ?? 0)`).

## Bypass attempts

| Attempt | Result |
|---|---|
| Relabel grade at sale | Caller grade ignored; `effectiveGradeForLot` reads persisted `grade`/`refusalReason`/`donRiskPct`/`moisturePct` |
| Lot split | `splitGrainLotForUnload` spreads the lot object (grade, moisture, wet clock, storageQuality); no clean clone |
| Herd replacement | `migrateHerdHealthStamps` carries disease/quarantine/treatments/evasion/material markers to the replacement |
| Donation | Lot-level gate enforced (`donationOutletDecision`); **herd-level not enforced** |
| Neighbour alternate buyer | Lot-level gate enforced; **herd-level not enforced** (F-04/F-05) |
| Feed diversion | Hazard assay refuses contaminated; `allowHazard` can still create an episode (the chain deepens rather than disappears) |
| Insurance | Lot-level gate; refused lot disposes, no cash mint |
| Collateral | Refused lot values 0; warehouse receipt required |
| Custom slaughter / salvage | Shared outlet vocabulary; lot-level gate where wired |

## Gaps

- **F-04/F-05**: `trade_with_neighbour` and `donate_product` do not call
  `livestockSaleGate`/`milkHoldStatus` for raw livestock-product lots. A quarantined or
  milk-held herd's stored product can leave through these outlets.
- **Custom slaughter / feed diversion herd parity**: these consume the lot-level vocabulary
  but not a herd-level `livestockSaleGate`; `allowHazard` remains a caller override.
- Neighbour standing is not part of spot/elevator/direct pricing; those use buyer standing
  only.

## Tool schema notes

- Outlet tools have closed schemas; caller price/grade/attestation keys are not part of
  the settled pricing path and are ignored (`ignoredLotOutletArgs`/`ignoredArgs`).
- `settle_elevator` explicitly ignores caller `priceCentsPerBu`, `basisCentsPerBu` and
  `premiumCentsPerBu` and returns them in `ignoredArgs`.
- `pledge_collateral` ignores `collateralValueCents`; the value is resolved from state.

## Verdict

**Partially functional** — every main outlet consumes the same lot/grade/food-safety truth
and ignores caller attestations, but the neighbour/donation herd-level bypass is a live
laundering path.
