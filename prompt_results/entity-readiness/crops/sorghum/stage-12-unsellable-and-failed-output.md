# Stage 12 - Unsellable and failed output (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 18% severe gate, sample on mycotoxin/sprout, contract quality failure, elevator rejection; fallback spot haircut, 0.8 contract fallback, drying/reconditioning, feed/manure diversion, hard stop not cash mint; `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds, `assertStateInvariants`; a drought-stressed or frost-killed crop must not mint phantom inventory.

## Claimed behaviour

A bad sorghum lot must be refused, discounted or diverted, never minted into cash.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Severe moisture gate | Pass | 18% catalog gate; `settledLotPriceCents` -> sample; elevator Night close `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` |
| Sample on mycotoxin | Pass | `mycotoxinRiskIndex` >= 50 -> sample via `effectiveGradeForLot` |
| Contract fallback | Pass (path exists) | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8. Sorghum is not in `CONTRACT_DISCOUNTED_CROPS`, so the generic harvest fallback does not apply to it; the specialty tool's premium branch requires a persisted contract instead |
| Zero-pay refusal | Pass | `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE` |
| No value floor | Pass | `settledLotPriceCents` zeroes an unsellable/unquoted lot even with a book value |
| Residue / traceability | Pass | PHI violation -> sample; spray records; storage pest gate |
| Invariants | Pass | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Replay keys | Pass | Elevator ticket id, harvest summary key, drying batch keys |
| Failed crop mints nothing | Pass | harvest requires `stage === 'mature'`; failed stands are terminated, not harvested |

## Trace

Sale -> `settledLotPriceCents` refusal/downgrade -> refusal envelope (no ledger posting) -> repair (`manage_storage`, `dry_batch`, `sample_lot`) -> retry. Failed stand -> termination -> no lot.

## Findings

No sorghum-specific unsellable defect was found. SG-07 (programme scope) is the one identity weakness at the sale path.

## Notes

No runtime probe.
