# Stage 12 - Unsellable and failed output (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 16% severe gate, sample on mould/mycotoxin/sprout, food-grade contract quality failure, elevator rejection; fallback spot feed haircut, 0.8 contract fallback, drying/reconditioning, feed/manure diversion, hard stop not cash mint; `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds, `assertStateInvariants`; nurse-crop use without a harvestable grain lot must not mint phantom inventory.

## Claimed behaviour

A bad oats lot must be refused, discounted or diverted, never minted into cash.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Severe moisture gate | Pass | 16% catalog gate; `settledLotPriceCents` -> sample; elevator Night close `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` |
| Sample on mycotoxin | Pass | `mycotoxinRiskIndex` >= 50 -> sample via `effectiveGradeForLot` |
| Contract fallback | Pass | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; oats in `CONTRACT_DISCOUNTED_CROPS` |
| Zero-pay refusal | Pass | `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE` |
| No value floor | Pass | `settledLotPriceCents` zeroes an unsellable/unquoted lot even with a book value |
| Residue / traceability | Pass | PHI violation -> sample; spray records; storage pest gate |
| Invariants | Pass | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Replay keys | Pass | Elevator ticket id, harvest summary key, drying batch keys |
| Nurse-crop phantom inventory | Pass | intercropping mints no grain lot; harvest requires a mature stand; straw only inside a completed harvest |

## Trace

Sale -> `settledLotPriceCents` refusal/downgrade -> refusal envelope (no ledger posting) -> repair (`manage_storage`, `dry_batch`, `sample_lot`, `dispose_expired_finished_good`) -> retry. Companion termination -> `terminateIntercrop` -> N credit, no grain lot.

## Findings

No oats-specific unsellable defect was found.

## Notes

No runtime probe.
