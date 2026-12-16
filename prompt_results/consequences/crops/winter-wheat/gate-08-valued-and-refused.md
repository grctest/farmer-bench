# Gate 8 — Valued and refused correctly (winter_wheat)

Verdict: **Pass (source-derived; not re-probed).**

- Grain and straw outlets consume persisted harvest truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves DON/germination/bruise/moisture before pricing; `CROP_QUALITY_REFUSED` comes from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- Straw income is posted once per lot (`STRAW_INCOME_POST_KEY`, `strawIncomeOnceKey`, `market-sale-paths.ts:35,249`), so a byproduct cannot be double-counted.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same lot truth.
- `winter_wheat` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1049`), so an uncontracted lot settles at the published `CONTRACT_FALLBACK_FACTOR = 0.8` spot price rather than being hard-gated (`contractSettlementMode`, `timing-curves.ts:1102`).
- A caller label cannot clear a DON/sprout refusal or mint a phantom straw lot.

Evidence: source-verified / committed-artifact.
