# Gate 8 — Valued and refused correctly (sunflower)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) with persisted DON/germination/bruise/moisture resolution; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- The lot is settled in pounds: `harvestToInventory` preserves the weight unit (`src/farmbench/engine/harvest.ts`) and the sale path prices quantity × unit price; the 28–32 lb/bu test-weight band is a quality input, not a bushel conversion of the lot.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same truth at 25¢/lb.
- `sunflower` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1059`): without a signed oil buyer the lot takes the 0.8 spot fallback (`CONTRACT_FALLBACK_FACTOR`, 1111).
- A caller label cannot clear a refusal or convert pounds to a corn 56 lb/bu profile.

Evidence: source-verified / committed-artifact.
