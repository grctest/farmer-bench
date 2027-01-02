# Verification

Source re-verification on 2026-12-29. No runtime probe was executed.

## Evidence classes

- `source-verified` — read from current `src/`/`lat.md/` in this pass.
- `committed-artifact` — not used.
- `runtime-probed` — none.
- `historical` — prior audit notes only; cross-checked against today's source, never used as proof of current status.

## Parcel catalog evidence

| Check | Result | Source | Class |
|---|---|---|---|
| `river_bottom_80` exists once | yes (id, 80 ac, A, `flood_risk`, 520000¢/ac, `starting_lease:false`) | `src/farmbench/catalog/data/parcels.json` | source-verified |
| Loader parses the catalog | `loadParcelCatalog` → `parseParcelCatalog` | `src/farmbench/catalog/parcels.ts#loadParcelCatalog`, `#parseParcelCatalog` | source-verified |
| Duplicate-id / feature validation | schema + `ids` set + feature union | `src/farmbench/catalog/parcels.ts` | source-verified |
| Opening state excludes the parcel | `buildStartingState` filters `parcel.starting_lease`; only `home_place_40` is leased | `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified |

## Named symbol anchors (current tree)

| Symbol | Present | Live caller / use | Class |
|---|---|---|---|
| `catalog/parcels.ts#parseParcelCatalog` | yes | `loadParcelCatalog` | source-verified |
| `state/land-state.ts#LandParcelState` | yes | engine/scoring/observe | source-verified |
| `parcel-transfers.ts#PARCEL_CLOSING_COST_PCT` | yes (2) | `parcelClosingCostsCents` | source-verified |
| `parcel-transfers.ts#parcelClosingCostsCents` | yes | `buy_land`, `sell_land`, auction | source-verified |
| `parcel-transfers.ts#parcelCostBasisCents` | yes | `sell_land`, `observe-views` | source-verified |
| `parcel-transfers.ts#parcelCapitalGainCents` | yes | `sell_land` | source-verified |
| `parcel-transfers.ts#parcelSaleQuoteCents` | yes | `sell_land`, auction, observe | source-verified |
| `parcel-transfers.ts#parcelSaleNetCashCents` | yes | `sell_land`, observe | source-verified |
| `lease-engine.ts#createLeaseAgreement` | yes | `create_lease`, auction, scenario | source-verified |
| `lease-engine.ts#LEASE_NOTICE_DAY` | yes (185) | `renewLeasesOnNoticeDay` | source-verified |
| `lease-engine.ts#LEASE_INSTALLMENT_DAYS` | yes ([1,215]) | `leaseRentNight`, `splitLeaseRent` | source-verified |
| `lease-engine.ts#renewLeasesOnNoticeDay` | yes | `lending-night.ts` | source-verified |
| `lease-engine.ts#settleLeaseAuction` | yes | `bid_on_land_auction` | source-verified |
| `lease-engine.ts#expireRentRenegotiationsForState` | yes | `obligations-night.ts#leaseRentNight` | source-verified |
| `soil.ts#createSoil` / `#SOIL_NITROGEN_BASELINES` / `#SOIL_TEXTURES` | yes | `buy_land`, `fieldForParcel`, agronomy | source-verified |
| `soil.ts#fieldCapacityMmForTexture` / `#wiltingPointMmForTexture` | yes | `createSoil` | source-verified |
| `soil.ts#phQualityFactor` / `#nutrientSufficiency` / `#applyLime` / `#nutrientMassBalance` | yes | agronomy, crop-nutrients, crop-operations | source-verified |
| `soil.ts#isTrafficable` / `#soilTrafficabilityReason` / `#waterStress` / `#updateSoilWithFlux` | yes | gates, observe, agronomy | source-verified |
| `soil.ts#erosionLossKgHaPerYear` / `#phosphorusPotassiumRunoffKgHa` | yes | agronomy, observe-views | source-verified |
| `field-history.ts#withFieldHistory` / `#cropHistorySequence` / `#yearsSinceHistoryCrop` / `#rotationAcceptance` / `#rotationDiversityIndex` / `#plantingRotationQuality` / `#ROTATION_INTERVAL_YEARS` | yes | crop-completion, planting, crop-zones | source-verified |
| `field-zones.ts#assertFieldZones` / bounds | yes | scenario, crop-zones, field-zones | source-verified |
| `field-zones.ts#buildFieldZonesFromSamples` / `#buildFieldZonesFromPlan` / `#rollupZoneScalars` / `#fieldZonesYieldFactor` | yes | `describeFieldZones` | source-verified |
| `realism/zone-nav.ts#zoneCropValues` | yes | `scoring.ts` (live in navCore) | source-verified |
| `realism/zone-observation.ts#zoneBriefingAlerts` | yes | `observe-views.ts` alert fan-in | source-verified |
| `tile-drainage.ts#installTile` / `#DEFAULT_TILE_SYSTEM` | yes | `install_tile`, `drainageNightEffects` | source-verified |
| `tile-drainage.ts#tileDrainageForSoilWater` / `#drainedWaterloggingFactor` / `#drainageTrafficabilityGain` | yes | agronomy-field-weather, spatial health | source-verified |
| `tile-drainage.ts#tileBlowoutProbability` / `#applyTileBlowout` / `#repairTileBlowout` / `#drainageNightEffects` | yes | agronomy-field-weather, automation, repair_tile | source-verified |
| `scoring.ts#computeNav` / `#computeDetailedNav` / `#forcedLiquidationBreakdown` | yes | scoring/terminal/observe | source-verified |
| `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` | yes (8,000) | navCore | source-verified |
| `state/invariants.ts#assertStateInvariants` | yes | state commit | source-verified |
| `water-rights.ts#fieldSetbackDistancesFromFeatures` / `#withFieldSetbacks` / `#MAX_FIELD_SETBACK_M` | yes | `set_field_setbacks`, water tools | source-verified |
| `community.ts#WATER_SETBACK_NEIGHBOUR_ID` | yes | water-rights | source-verified |

## lat.md references

All non-test, non-cache Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md` were read. The prompt's required documents (`land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`) are present and resolve.

## Commands used

None that run tests or a provider. Only file reads / `rg` symbol scans.

## Summary

- Missing anchors: 0.
- Zero-caller anchors: `fieldZonesYieldFactor` / `rollupZoneScalars` are read-side only (used by `get_zones`, not the yield path); zone yield itself flows through `zone.yieldPotentialPct` in `crop-zones.ts`. Not a dead-code defect.
- Runtime: not probed.

---

# Implementation verification (2026-01-02)

Runtime checks run against the merged working tree after the fixes. Test file:
`tests/unit/entity-readiness/land-river-bottom-80.test.ts` (12 tests, all pass).

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/land-river-bottom-80.test.ts` | 12 pass, 0 fail (53 expects) |
| `bun test tests/unit/entity-readiness/land-hill-quarter-160.test.ts tests/unit/entity-readiness/land-home-place-40.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/land-auction-fixes.test.ts tests/unit/entity-readiness/land-river-bottom-80.test.ts` | 28 pass, 0 fail |
| `bun test tests/unit/engine/invariants.test.ts tests/unit/invariants-wave6-subseams.test.ts` | 14 pass, 0 fail |
| `bunx biome check --write tests/unit/entity-readiness/land-river-bottom-80.test.ts` | clean |
| `bunx biome check <touched src files>` | 3 pre-existing format errors in `land-auctions.ts` / `leases.ts` left by concurrent workers; no errors introduced by this pass |
| `bunx tsc --noEmit` (timeout 400s) | environment-limited: timed out (exit 124) with no diagnostics emitted before the cutoff; whole-repo type check too slow on this machine |
| `bun test tests/golden/noop-run.test.ts` | fails *catalog* hash (catalog data changed by parallel workers); no catalog file was touched by this pass |

## Behaviours re-probed (all through the public dispatcher)

- RB-01: `buy_land` and a won `auction_river_bottom_rent` give `field.parcelFeatures ===
  ['flood_risk']` and `field.distanceToWaterM === 8`; `dads_place_240` (no catalog features) keeps
  no feature list and `distanceToWaterM === 60`.
- L-01: imported `COMMODITY_CYCLE_MIN/MAX`, `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` reproduce
  `leaseAuctionReserveCentsPerAcre(520000, 'A', 1) === 17805`.
- L-03: `buy_land` then `sell_land` returns `parcelProfitReconciliation` with
  acquisition 41,600,000c + closing 832,000c = basis, sale closing = 2% of the quote, net proceeds
  = quote − closing, and `capitalGainSignedCents === saleGainLossCents`; a rented parcel has no
  `land_acquisition_price:` funds row.
- L-04: `withHarvestHistoryOncePerCropYear` writes the crop-year into each `zoneHistories` series
  in the same completion write, and a repeat writer call is idempotent.
- L-06: tampering a field's `parcelFeatures` fails `assertStateInvariants` with
  `missing catalog feature flood_risk`; `distanceToWaterM: 5000` fails with `setback
  distanceToWaterM`; a featureless parcel passes.
- L-07: every rent lot publishes `reservePriceCents === reserveCentsPerAcre`, a bid of reserve − 1
  is `AUCTION_BELOW_RESERVE`, and a sale lot still reports its catalog total reserve.

## Not verified here

- No fixed-seed 365-day season was executed; the economic verdict remains unestablished.
- Whole-repo `bun run types` did not finish within 400s on this machine (environment-limited).
