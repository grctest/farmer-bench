# Gate 8 — Valued and refused correctly (corn)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted lot truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves grade from lot-carried DON, germination, bruise, moisture and severe-moisture gates before any ticket; a caller grade label cannot clear them.
- `cropQualityRefusal` (`src/farmbench/engine/crop-quality.ts`) plus `saleRefusalFor` (`src/farmbench/engine/market-sale-paths.ts:157`) produce `CROP_QUALITY_REFUSED`; refused lots pay zero and expose the disposal fallback.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) is the sale-side grade for stored lots; `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) prices the same values.
- Corn is not in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042`), so no 0.8 fallback applies; corn gets its catalog/spot truth.
- `corn_early` inherits corn's handling profile via `grainHandlingCropIdFor` (`src/farmbench/engine/drying.ts:421`) and corn's Ky via `waterStressCropIdFor` (`src/farmbench/engine/yield.ts:230`) by design; its own 195 bu/ac ceiling and 0.55 disease resistance come from `corn_early.json` and `src/farmbench/engine/varieties.ts:43-51`.

Evidence: source-verified / committed-artifact.
