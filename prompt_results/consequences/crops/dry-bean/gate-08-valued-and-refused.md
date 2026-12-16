# Gate 8 — Valued and refused correctly (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves DON/germination/bruise/moisture and applies the dry-bean 22% severe-moisture gate (`DRY_BEAN_SEVERE_MOISTURE_PCT`, referenced in `market-sale-paths.ts`); `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values.
- `dry_bean` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1062`): an uncontracted lot takes the 0.8 spot/feed fallback (`CONTRACT_FALLBACK_FACTOR`, 1111), never a hard gate.
- A caller label cannot clear a split/foreign-material/sample refusal or mint a premium.

Evidence: source-verified / committed-artifact.
