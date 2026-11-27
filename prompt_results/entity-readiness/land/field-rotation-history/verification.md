# Verification record — field-rotation-history

## Commands and limits
- Direct reads used: `lat.md/*.md` (excluding tests/.cache), root `README.md`, `CHANGELOG.md`; `src/farmbench` source-first.
- Symbol verification: `grep -rnw <symbol> src/farmbench --include='*.ts'` for every cited symbol; catalog values verified by direct read of `parcels.json` and `land-auctions/auctions.json`.
- NOT run (operator instruction): `bun test`, `bun run check` (full check chain), dispatcher probe, any live model provider. No runtime-probed claims are made.
- No Bun test / `bun run check` command was run. `lat check` was invoked once (read-only) and returned an undetailed "Check failed"; no CLI was available to show errors. No `lat.md/` file was modified by this audit, so that result is pre-existing graph state, not an audit-caused regression.
- No source/test/catalog/config/`lat.md/` file was modified.

## Declared frame
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Evidence classes used
- source-verified: current code paths and constant values (majority of claims).
- committed-artifact: catalog JSON values (parcel attributes, auction lots).
- runtime-probed: none.
- historical: CHANGELOG/prior-report statements, never used to establish current status.

## Absent symbols (recorded as findings, not dropped)
- `createFieldZones` — zero matches in `src/farmbench`; real builders are `field-zones.ts#buildFieldZonesFromSamples` / `#buildFieldZonesFromPlan` (caller-free) — F-05.
- No `get_zones` tool exists (doc in `field-zones.ts#describeFieldZones` names one); live tools are `get_management_zones`, `get_zone_detail`, `get_zone_alerts`.

## Verified-live symbols (representative)
`parseParcelCatalog`, `LandParcelState`, `parcelClosingCostsCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleQuoteCents`, `parcelSaleNetCashCents`, `createLeaseAgreement`, `LEASE_NOTICE_DAY`, `LEASE_INSTALLMENT_DAYS`, `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `cropShareSettlement`, `settleDueCropShare`, `leaseStructureSettlement`, `renewLeasesOnNoticeDay`, `expireRentRenegotiations`, `renegotiateLeaseRent`, `leaseAuctionReserveCentsPerAcre`, `neighbourAuctionBids`, `settleLeaseAuction`, `SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX`, `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, `isTrafficable`, `soilTrafficabilityReason`, `waterStress`, `updateSoilWithFlux`, `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`, `withFieldHistory`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance`, `rotationDiversityIndex`, `plantingRotationQuality`, `ROTATION_INTERVAL_YEARS`, `assertFieldZones`, `FIELD_ZONES_MIN/MAX`, `ZONE_YIELD_POTENTIAL_MIN/MAX`, `ZONE_ACRES_TOLERANCE`, `fieldZonesYieldFactor`, `rollupZoneScalars`, `zoneCropValues`, `zoneBriefingAlerts`, `zoneWorkOrderSlice`, `zoneSpray`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `installTile`, `DEFAULT_TILE_SYSTEM`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileBlowoutProbability`, `applyTileBlowout`, `repairTileBlowout`, `drainageNightEffects`, `computeNav`, `computeDetailedNav`, `SOIL_QUALITY_CENTS_PER_ACRE`, `forcedLiquidationBreakdown`, `fsaEligibility`, `get_field_status`, `get_land_auctions`, `buildObservation`, `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`, `assertStateInvariants`, `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`.

## Verified advisory-only / no live caller (findings)
`parcel-transfers.ts#drainageAssessmentCents`, `#seedProductionContractCents`, `#practicePremiumCentsPerAcre`; `leases.ts#cropShareSettlementCents`; `lease-engine.ts#leaseEarlyTerminationCents`, `#leaseImprovementCompensationCents`; `programs.ts#crpEnrollmentEffects`; `field-history.ts#withFieldAndZoneHistory`, `#withZonedHistory`, `#withFieldZoneHistories`, `#withPlantingHistoryQuality`; `field-zones.ts#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan`, `#describeFieldZones` (and transitively `fieldZonesYieldFactor`, `rollupZoneScalars`).

## Verified-stale prompt notes
- "renegotiations stored accepted|refused" — false: `land-auctions.ts#request_rent_renegotiation` stores `status:'pending'` and `lease-engine.ts#expireRentRenegotiations` transitions it.
- "leaseNoticeRequiredDay/missedNoticeRecurrenceDay have no engine callers" — false: `lease-engine.ts#1197` and `#1244` call them live.
