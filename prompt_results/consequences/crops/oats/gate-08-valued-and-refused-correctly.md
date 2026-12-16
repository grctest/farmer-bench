# Gate 8 — Valued and refused correctly (oats)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) with persisted DON/germination/bruise/moisture resolution; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same lot truth on the 32 lb/bu basis.
- `oats` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1052`): without a signed buyer it settles at the 0.8 spot/feed fallback (`CONTRACT_FALLBACK_FACTOR`, `timing-curves.ts:1111`) instead of the full contracted band.
- A caller label cannot clear a refusal or upgrade a low-test-weight lot; test weight comes from the handling profile (`publishedTestWeightBandForCrop`).

Evidence: source-verified / committed-artifact.
