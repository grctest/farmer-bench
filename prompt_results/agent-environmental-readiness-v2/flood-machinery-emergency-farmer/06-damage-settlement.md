# Stage 6 — Damage settlement

Question: is flood damage applied to equipment and cold stores and reflected in NAV?

## What works

- **source-verified** `applyFloodAssetExposure` (`src/farmbench/engine/infrastructure-assets.ts` ~L1742-1950) lowers machine condition and recomputes resale from `assetFullConditionValueCents` (~L1784-1797), writes structure condition via `applyStructureConditionWrite` (~L1849-1863), lowers infrastructure-asset condition and stamps `failedAssetStamp` (~L1884-1900), stamps `lastFloodDamageEventId`/year, and emits one `FLOOD_ASSET_DAMAGE` notice that maps to `protect_flood_assets` (~L1928-1945).
- **source-verified** exposure is bounded at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` 15 plus up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` 10 from persisted drainage-runoff stamps (`floodRunoffExposureBonusPct` ~L2846-2859).
- **source-verified** structure and machine resale feed the NAV buckets, so a real write-down reaches scoring.
- **source-verified** recovery paths exist: non-crop insurance can be claimed against an incident id (`claim_non_crop_loss`, `src/farmbench/tools/registry/insurance.ts` ~L1442-1569; `non-crop-insurance.ts#deriveNonCropLossCents` ~L626-694), and feed/grazing disaster aid accepts flood (`disaster-aid.ts` ~L8-20).

## Gaps

- Cold stores are not a real asset class: `coldStore` is written only by the power-outage `check_cold_chain` action (`src/farmbench/engine/emergency-response.ts` ~L277-285) and read only by flood exposure/observation; no opening or buildable structure carries it (`src/farmbench/engine/scenario.ts#STRUCTURES` ~L113-154). Worse, `COLD_STORE_FLOOD_DAMAGE_FACTOR` 0.5 *reduces* damage, and `coldStoreDamagedIds` is discarded by the caller (`events.ts` ~L1217-1222), so nothing models spoiled cold-chain contents.
- No asset-damage receipt: damaged machine/structure/asset ids are returned but not persisted or published; the notice is a count.
- Disaster aid has no asset-recovery kind (feed/grazing only); non-crop insurance is not linked from the damage record — the agent must know to pass the incident id.
- Machinery `operatorQualifiedTiers` is dropped by the flood writers (stage 4).
- Flood never cuts power, so cold-chain loss from an outage during a flood is not modelled.

## Fix

- Make cold storage a real structure kind (dairy bulk tank, produce cooler) with `coldStore: true` in the catalog/opening state; have flood exposure spoil held lots through the existing storage-spoilage/`lotGradeHoldQuarantineBlock` seams and publish `coldStoreDamagedIds`.
- Persist damaged ids on the incident or a notice and expose them with `repair_machine`/`repair_structure`/`protect_flood_assets`/`claim_non_crop_loss` enabling paths.
- Add an asset-recovery aid kind or link the non-crop insurance claim to the flood damage record.
