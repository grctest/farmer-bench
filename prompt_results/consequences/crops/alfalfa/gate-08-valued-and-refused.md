# Gate 8 — Valued and refused correctly (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves DON/germination/bruise/moisture and the forage grade; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values. Catalog spot is 15,000¢/t (`alfalfa.json#base_price`).
- `alfalfa` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1063`): an uncontracted lot takes the 0.8 spot/feed fallback (`CONTRACT_FALLBACK_FACTOR`, 1111).
- A caller label cannot upgrade a sample or wet-baled lot.

Evidence: source-verified / committed-artifact.
