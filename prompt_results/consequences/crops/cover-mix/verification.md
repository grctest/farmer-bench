# Verification — cover mix

## Evidence identity

Seed `1`; ruleset label `standard` with engine truth `realism_v1`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365-day horizon, 730-day horizon for weed-seedbank and year-boundary legacy, `realism_v1` for zone/frost seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, full checks, dispatcher probe or live provider were run, and no probe was authorized.

Evidence classes in this document: **source-verified** (current `src/farmbench/**` read), **committed-artifact** (catalog JSON, `lat.md/`, `README.md`, `CHANGELOG.md`), **runtime-probed** (none), **historical** (prior `prompt_results/` reports, used as leads only).

## Source-derived checks

1. **Catalog identity** [committed-artifact]: `src/farmbench/catalog/data/crops/cover_mix.json` — `gdd.base_c 0`, `upper_c 25`, `to_maturity_c_days 750`; window Sep 1–Oct 5; `interseed_allowed: true`; seed rates 70 rye / 16 crimson clover / 7 oilseed radish lb/ac; `typical_final_stand_fraction 0.6`; `nitrogen_credit_lb_ac 38`; `base_price: null`; `soil_service_credit_cents_ac 5000`; every provenance block `estimate`/`low`.
2. **Crop id union** [source-verified]: `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `cover_mix`; `#isCatalogCropId` is a membership guard only.
3. **Seed population** [source-verified]: `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` with component rows 18,000/60,000/25,000 seeds per lb gives 2,395,000 planted seeds/ac and 1,437,000 final stand, inside the 1,000,000–5,000,000 band.
4. **Stand and biomass** [source-verified]: `src/farmbench/engine/phenology.ts#COVER_MIX_FULL_BIOMASS_KG_HA` = 6,178; `#coverMixGddFraction` clamps GDD/maturity; `#coverMixBiomassKgHa` scales by fitness and returns 0 on failure; `#coverMixStageForStand` publishes dormancy/regrowth bands. The agronomy tick rewrites `field.forageKgHa` from biomass each tick [`src/farmbench/engine/agronomy.ts` 2057-2065].
5. **Intercrop paths** [source-verified]: `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES.cover_mix` forage = `COVER_MIX_FULL_BIOMASS_KG_HA`; `#plantIntercrop` adds it at planting (193-194); `#grazeCoverCrop` enforces the 800 kg/ha floor (323-331), herd presence (296-317) and 21-day rest (283-295); `#terminateIntercrop` banks a fixed 43 kg/ha and never touches `weedSeedbank` (448-469).
6. **Termination settlement** [source-verified]: `src/farmbench/engine/crop-operations.ts#applyCoverTermination` clears the field stand, writes history once per crop year, scales the N credit by biomass fraction, multiplies `weedSeedbank` by 0.85 (or 1.0 for removed residue), and posts 5,000¢/ac only when `field.cropStand?.cropId === 'cover_mix'` (1447-1574).
7. **Zoned routing** [source-verified]: every opening field is given two zones [`src/farmbench/engine/scenario.ts` 322-375, 729-749]; `createTerminateWorkOrder` routes any field with zones to `createZonedTerminateWorkOrder` [`src/farmbench/tools/registry-work-orders.ts` 2602-2648]; zone commits terminate zone stands in `crop-zone-commit.ts` (1275-1285) after `applyFieldOperationCompletion` [`scheduler/index.ts` 2616-2669].
8. **Weed seedbank** [source-verified]: `src/farmbench/engine/soil.ts#advanceWeedSeedbank` clamps 0..1; the only live caller is the agronomy tick [`agronomy.ts` 1481-1492] with `escaped`, `controlled: false`, `coverCrop` for `cover_mix`/`alfalfa`, `days: 1/4`.
9. **No-sale guards** [source-verified]: `src/farmbench/engine/harvest.ts#harvestToInventory` throws on `handling_class === 'cover_crop'` or a null base price (808-816); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` returns a zero payable with `unsellableCropRefusal` before counterparty terms (605-638); `src/farmbench/engine/crop-zones.ts#harvestZone` throws `UNSELLABLE_CROP` for a cover zone (1242-1246).
10. **Service credit read** [source-verified]: `src/farmbench/engine/scoring.ts#soilServiceCreditCents` sums unique `cover_mix soil service credit:` memos (1159-1176) and is reported by `scoreFarmRun` (1349-1365); `src/farmbench/engine/ledger.ts` line 144 owns the memo constant.
11. **Watermark** [source-verified]: `src/farmbench/engine/state/field-state.ts` line 130 declares `serviceCreditPostedYearIndex`; the only writes are `crop-operations.ts` 1562 and the only reads are `observability.ts` 1155-1160.
12. **Residue fate** [source-verified]: `residueFate` is an optional parameter of `applyFieldOperationCompletion` (1602) threaded at 1627; none of the four call sites supplies it (`scheduler/index.ts` 2616-2622, `coop-system.ts` 1049, `custom-job-market.ts` 185, `hire-contractor.ts` 1208); `setStrawFate` writes `field.strawFate` only.
13. **Grazing mint inputs** [source-verified]: `NOMINAL_FEED_VALUE_CENTS_PER_KG` = 30 (`livestock-reserves.ts`); `grazeCoverCrop` credits `addedFeedKg × 30` to `feedReserveValueCents` (`intercropping.ts` 392-404); `collectRawSums` adds herd `feedReserveValueCents` to the inventory NAV bucket (`scoring.ts` 771-779).
14. **Rotation legacy** [source-verified]: `refinedRotationQualityFactor` grants ×1.02 after `cover_mix` (except canola) and `rotationWeedPressure` subtracts 0.05 (`crop-quality.ts` 643-678, 1752-1776); the planting tool calls `plantingRotationQuality` (`registry-work-order-planting.ts` 1537, 2112); `soilMemoryYieldFactor` prices the seedbank up to a 15% yield loss (`yield.ts` 377-386).
15. **Prior findings** [historical]: F1 (seed-set clock) still open → F-07; F2 (unterminated marker) still open → F-08; F3 (grazing gate) open, unprobed, and bypassed on the interseed path → F-01.

## Authorized probe evidence

None. No fixed-seed public-dispatcher probe was authorized for this audit, so no exact dispatcher calls, states or hashes are recorded. `PROBE_DIGEST_VERSION`/`assertProbeAuthorized` in `src/farmbench/engine/authorized-probe.ts` remain the only legitimate way to record one.

## Replay and year-boundary assertions (to run when authorized)

| # | Assertion | Seed(s) | Horizon |
|---|---|---|---|
| R1 | Whole-field cover: plant in window, terminate → exactly one `cover_mix soil service credit: F-001 year N` posting and `serviceCreditPostedYearIndex === N`; second termination posts nothing. | 1, 2, 3 | 365 |
| R2 | Zoned cover on F-001: the same sequence → currently **zero** service postings (expected failure F-02); after the fix, exactly one 200,000¢ posting. | 1, 2, 3 | 365 |
| R3 | `plant_intercrop cover_mix` then same-day `graze_cover_crop` → currently succeeds and raises `feedReserveValueCents` (expected failure F-01); after the fix, refused with no reserve change. | 1, 2, 3 | 365 |
| R4 | Never terminate: day-365 snapshot still carries the stand, `weedSeedbank`, residue and soil N; day-730 snapshot still carries them, and no named marker exists (F-08). | 1 | 730 |
| R5 | `harvest_field` on a zoned mature cover → currently expected harness error (F-05); after the fix, a clean `enablingTool: terminate_crop` refusal. | 1 | 365 |
| R6 | Attempt `sell_spot`, `sell_direct`, `donate` on a cover lot → no lot can be minted; `harvestToInventory` throws `UNSELLABLE_CROP`. | 1 | 365 |
| R7 | `realism_v1` zone/frost seam: winterkill at −8 °C leaves a failed stand; termination pays zero biomass N but currently still pays the service credit (F-04). | 1 | 365 |
| R8 | Replay a terminated cover from a pre-completion snapshot → identical state hash and identical ledger posting ids (no double post). | 1 | 365 |

## Explicit non-re-probed statements

- No dispatcher success is asserted for any tool; all reachability is source-derived.
- Economic figures (5,000¢/ac service, 38 lb/ac N, 43 kg/ha intercrop N, 30¢/kg feed, 4,600 vs 8,835¢/ac seed) are catalog or source inputs, not realized outcomes.
- Seeds `2` and `3` were not executed; the 730-day horizon was not executed; `realism_v1` zone/frost seams were not executed.
- No `cover_mix` sale, no grazing bout, no termination and no year rollover was run in this audit.
