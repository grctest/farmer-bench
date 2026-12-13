# Stage 12 - Unsellable and failed output (`winter_wheat`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 16% severe gate, sample on sprout/mycotoxin/DON, contract quality failure, elevator rejection; fallback spot haircut, 0.8 contract fallback, drying/reconditioning, feed/manure diversion, hard stop not cash mint; `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds, `assertStateInvariants`; failed/un-vernalized crop handled without a phantom grain or straw lot across the boundary.

## Claimed behaviour

A failed wheat lot must be refused, discounted or diverted, and a stand that never matures must not mint grain/straw.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Severe moisture gate | Pass | 16% catalog gate; `settledLotPriceCents` -> sample above it; elevator Night close `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` |
| Sample on sprout/DON | Pass | `sproutGrade`, `donRiskPct` >= 50 -> sample (`effectiveGradeForLot`, `settledLotPriceCents`) |
| Contract fallback | Pass | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; winter wheat is in `CONTRACT_DISCOUNTED_CROPS` |
| Zero-pay refusal | Pass | `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE` |
| No value floor above the quote | Pass | `settledLotPriceCents` zeroes an unsellable/unquoted lot even when a book value exists |
| Residue / traceability | Pass | PHI violation at harvest -> sample + violation; spray records; storage pest gate |
| Invariants | Pass | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Replay keys | Pass | Elevator ticket id, harvest summary key, drying batch keys |
| Failed stand mints nothing | Pass | harvest requires `stage === 'mature'` (`applyHarvestCompletion` throws otherwise); failed stands are cleared by termination, not harvested; straw is minted only inside a completed harvest |

## Trace

Sale -> `settledLotPriceCents` refusal/downgrade -> tool refusal envelope (no ledger posting) -> repair (`manage_storage`, `dry_batch`, `sample_lot`, `dispose_expired_finished_good`) -> retry. Failed stand -> termination -> no lot.

## Findings

No winter-wheat-specific unsellable defect was found.

## Notes

The multiple-year boundary does not create a phantom straw lot because the straw lot is minted inside `applyHarvestCompletion`, which requires a mature stand and a completed order. No runtime probe.
