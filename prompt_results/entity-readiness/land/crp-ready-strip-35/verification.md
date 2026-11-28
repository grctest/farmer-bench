# Verification — CRP-ready strip 35 (`crp_ready_strip_35`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Evidence classes used
- **source-verified:** direct reads of `src/farmbench/**` in this session (cited per claim).
- **committed-artifact:** `catalog/data/*.json`, README/CHANGELOG text and dated files read from disk; not proof of current runtime behavior.
- **runtime-probed:** none. No dispatcher probe, `bun test`, `bun run check`, or model provider was run.
- **historical:** prior dated audit folders and CHANGELOG entries; used only to locate candidate probes.

## Verified symbol inventory (current source)
- Present and live: `parseParcelCatalog`, `LandParcelState`, `PARCEL_CLOSING_COST_PCT`, `parcelClosingCostsCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleQuoteCents`, `parcelSaleNetCashCents`, `buy_land`, `sell_land`.
- Present and live: `createLeaseAgreement`, `LEASE_NOTICE_DAY=185`, `LEASE_INSTALLMENT_DAYS=[1,215]`, `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `cropShareSettlementCents`, `leaseStructureSettlement`, `settleDueCropShare`, `renewLeasesOnNoticeDay`, `expireRentRenegotiations`, `request_rent_renegotiation`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`.
- Present and live: `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime`, `nutrientMassBalance`, `SOIL_QUALITY_CENTS_PER_ACRE`, `isTrafficable`, `soilTrafficabilityReason`, `waterStress`, `updateSoilWithFlux`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`.
- Present and live: `withFieldHistory`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex`, `assertFieldZones`, `FIELD_ZONES_*`, `ZONE_ACRES_TOLERANCE`, `buildFieldZonesFromSamples/Plan`, `installTile`, `DEFAULT_TILE_SYSTEM`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `drainageNightEffects`.
- Present and live: `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX`, `settleLeaseAuction`, `bid_on_land_auction`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, `lienSaleGuard`, `forcedLiquidationBreakdown`, `computeDetailedNav`, `assertStateInvariants`.
- Live but advisory/read-side only: `plantingRotationQuality`/`withPlantingHistoryQuality`, `rotationPenaltyForZone`, `appendZoneHistory`/`withFieldZoneHistories` (F-04), `fieldZonesYieldFactor`/`rollupZoneScalars` (F-05), `landRightsAdvisory` quotes (F-03). `revaluedLandQuoteCents` is live but unpersisted (F-01). Live: `refinedRotationQualityFactor` (field-level) and `zonedRotationPenaltyFactor` (empty zone store).

## Source-derived arithmetic (not runtime)
- Opening clock is `yearIndex:0` (`engine/clock.ts:77`), so `revaluedLandQuoteCents` returns book value and `parcelCapitalGainCents` is 0 for a same-season sale; from yearIndex 1 the quote jumps to the calibrated farmland midpoint 1,215,000 c/ac (`calibrated-finance.ts:576,662-665`) (F-01).
- `parcelClosingCostsCents` = 2% of price; `parcelSaleNetCashCents` = quote − closing costs; cost basis includes purchase closing costs (`parcel-transfers.ts:13,65-134`).
- Auction reserve = pricePerAcre × 0.032 × SOIL_RENT_MULTIPLIER × clamped commodityCycle (0.6–1.4), floored at 1 c/ac (`lease-engine.ts:691-713`).
- Soil-quality NAV bucket = acres × 8,000 c × (factor−1), factor clamped 0.5–1.1 with compaction/deep/stone write-downs (`scoring.ts:251,375-396`).

## Boundaries
- No claim of runtime success: dispatcher reachability, real settlement and a 365-day fixed-seed terminal state are **not re-probed** in this pack.
- Seed/ruleset/opening scenario/horizon were not probed; profitability is not established and cannot be inferred from the committed scripted reference (`README.md:3-5`, committed-artifact).
