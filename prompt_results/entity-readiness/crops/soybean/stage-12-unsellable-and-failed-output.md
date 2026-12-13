# Stage 12 - Unsellable and failed output (`soybean`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** fail the 18% severe gate, sample grade on mycotoxin/sprout, lose a food-grade contract on off-type/cleanout, elevator rejection; fallback spot at grade haircut, contract fallback 0.8, drying/reconditioning, feed/manure diversion, hard stop rather than cash mint; `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds, `assertStateInvariants`; identity gates not bypassable by a caller label.

## Claimed behaviour

A bad soybean lot should be refused, discounted or diverted, never turned into cash or sold twice.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Severe moisture gate | Pass | 18% catalog gate; `settledLotPriceCents` downgrades above it; elevator Night close returns `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` |
| Sample grade on mycotoxin | Pass | `mycotoxinRiskIndex` >= 50 -> sample via `effectiveGradeForLot`; DON `donAdjustedMycotoxinRisk` |
| Contract fallback | Pass | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; soybean is not in `CONTRACT_DISCOUNTED_CROPS`, but IP-backed programme lots use `#ipBackedContractFactor` (0.8 without a signed contract) |
| Zero-pay refusal | Pass | `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `src/farmbench/engine/market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE`; refusal returns `priceCentsPerUnit: 0` and a disposal hint |
| No unsellable -> cash | Pass | `settledLotPriceCents` returns zero for a null/zero market quote even with a booked lot value; `unsellableCropRefusal` |
| Residue / traceability holds | Pass | PHI violation at harvest stamps sample grade; spray records; storage pest buyer gate |
| Identity gates from persisted truth | Pass (with SBA-07) | `deriveIdentityRecord` fills from lot/field; caller-supplied gate arguments are echoed in `ignoredArgs` |
| Invariants | Pass | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` run by `runTick`/facade and effects |
| Replay keys | Pass | Elevator ticket id, harvest summary key, haul receipt id, drying batch keys |

## Trace

Sale attempt -> `settledLotPriceCents` refusal/downgrade -> tool returns refusal envelope (no ledger posting) -> agent repairs with `manage_storage`/`dry_batch`/`sample_lot`/`file_specialty_document`/`dispose_expired_finished_good` -> retry. State invariants run each tick.

## Findings

- SBA-07 (Medium) is the one identity weakness: a programme without `allowedCropIds` cannot reject a mismatched crop by scope, although its SKU/isolation gates still bind.

## Notes

`refusedSaleDisposal` maps a refusal to a disposal route; no phantom cash path was found. No runtime probe.
