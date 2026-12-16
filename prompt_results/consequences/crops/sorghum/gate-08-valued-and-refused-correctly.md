# Gate 8 — Valued and refused correctly (sorghum)

Verdict: **Pass (source-verified; not re-probed).**

- Every outlet consumes `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) with persisted DON/germination/bruise/moisture resolution; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same truth. The 56 lb/bu profile is sorghum's own via `grainHandlingCropIdFor` (identity for `sorghum`, `drying.ts:421-423`), and `publishedTestWeightBandForCrop` has a sorghum-specific guard (`src/farmbench/engine/crop-quality.ts:2788-2789`) so a high-quality sorghum lot cannot drift to a corn-like 60 lb/bu.
- 450¢/bu is the catalog price (`sorghum.json#base_price`), not corn's 460¢/bu.
- `ip_sorghum` specialty programme exists (`src/farmbench/engine/specialty-contracts.ts:818`), so a caller cannot fake identity-preserved grading.

Evidence: source-verified / committed-artifact.
