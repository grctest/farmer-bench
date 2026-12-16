# Gate 8 — Valued and refused correctly (canola)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) with persisted DON/germination/bruise/moisture resolution; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same truth at 1,050¢/bu.
- No legume credit is applied to canola: `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`) withholds the +2% predecessor credit from canola, and the legume N credit is banked only on a legume's termination (`legumeNCreditForCrop`, `src/farmbench/engine/crop-zones.ts:1505`) into the successor's soil pool, never into canola as a predecessor bonus.
- `canola` is not in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042`), so no 0.8 fallback applies.
- A caller label cannot clear a refusal or add a legume credit.

Evidence: source-verified / committed-artifact.
