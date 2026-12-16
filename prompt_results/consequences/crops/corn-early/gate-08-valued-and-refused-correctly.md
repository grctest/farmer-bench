# Gate 8 — Valued and refused correctly (corn_early)

Verdict: **Pass (source-derived; not re-probed).**

- All outlets price from persisted lot truth through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`): DON, germination, bruise, moisture/severe gates resolve before any ticket, and `cropQualityRefusal`/`saleRefusalFor` emit `CROP_QUALITY_REFUSED`.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values.
- The hybrid inherits corn's moisture profile and Ky by documented alias (`grainHandlingCropIdFor:421`, `waterStressCropIdFor:230`), while its own 195 bu/ac ceiling comes from `corn_early.json` and its yield potential factor 0.96 from `varieties.ts:51`. A caller label cannot clear a refusal or lift a grade.
- `corn_early` is not in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042`).

Evidence: source-verified / committed-artifact.
