# Verification and limits — `crp_ready_strip_35`

## Persona record

Seed `1` (recorded, not probed) · ruleset `standard` (with `SPATIAL_DEFAULTS` zones + 1 m grid) · opening `standard` · horizon 365 days / 4 phases / 1,460 ticks. No fixed-seed dispatcher probe: **runtime was not re-probed** (no operator authorization). The optional probe described in the prompt was skipped.

## What was checked (source-first)

Read in full or targeted: `lat.md/` non-test docs (focus: `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, `information-programs.md`, `spatial-realism.md`), root `README.md`, `CHANGELOG.md`.

Source files and symbols traced:

| Area | Symbols | Result |
|---|---|---|
| Catalog | `catalog/data/parcels.json`, `catalog/parcels.ts#parseParcelCatalog`, `engine/state/land-state.ts#LandParcelState`, `engine/state/field-state.ts#parcelFeatures` | 35 ac / C / `program_eligible` / 180,000¢ per acre; one ID; schema + uniqueness validated |
| Acquisition | `tools/registry/leases.ts#buy_land/#sell_land`, `engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT/#parcelClosingCostsCents/#parcelCostBasisCents/#parcelCapitalGainCents/#parcelSaleQuoteCents/#parcelSaleNetCashCents/#revaluedLandQuoteCents/#parcelMinimumDownPaymentCents` | Live, state-derived, once-keyed; LAND-A feature gap confirmed |
| Lease | `engine/lease-engine.ts#createLeaseAgreement/#LEASE_INSTALLMENT_DAYS/#flexLeaseRentCents/#renewLeasesOnNoticeDay/#settleDueCropShare/#settleLeaseAuction/#LEASE_AUCTION_PRICING`, `engine/lease-shared.ts#LEASE_NOTICE_DAY`, `engine/finance/obligations-night.ts#leaseRentNight`, `engine/finance/lending-night.ts#settlementSweepsNight` | Live on days 1/215, notice day 185, Night rollover; renegotiation live |
| Soil | `engine/soil.ts#createSoil/#SOIL_NITROGEN_BASELINES/#SOIL_TEXTURES/#fieldCapacityMmForTexture/#wiltingPointMmForTexture/#phQualityFactor/#nutrientSufficiency/#applyLime/#nutrientMassBalance/#isTrafficable/#soilTrafficabilityReason/#updateSoilWithFlux/#coverFractionForField/#nitrateLeachingKgHa` | Texture truth reaches agronomy/nutrient demand/observation |
| NAV | `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE/#environmentalQualityBreakdown/#computeNav/#computeDetailedNav/#forcedLiquidationBreakdown/#navCore` | 8,000¢/ac, clamp 0.5–1.1, compaction/deep/stone write-downs live; no CRP bucket |
| History / zones | `engine/field-history.ts#withFieldHistory/#cropHistorySequence/#yearsSinceHistoryCrop/#rotationAcceptance/#rotationDiversityIndex/#plantingRotationQuality`, `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `engine/field-zones.ts#assertFieldZones/#fieldZonesYieldFactor`, `engine/realism/zone-nav.ts#zoneCropValues`, `engine/realism/zone-observation.ts#zoneBriefingAlerts` | Live; L-04 mirror caveat confirmed |
| Drainage | `engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM/#installTile/#tileDrainageForSoilWater/#drainedWaterloggingFactor/#drainageTrafficabilityGain/#applyTileBlowout/#repairTileBlowout/#drainageNightEffects` | Live default 15 m/1.1 m/12 mm·d⁻¹/95,000¢·ac⁻¹; repair 8% |
| Auction | `engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre/#neighbourAuctionBids/#settleLeaseAuction`, `tools/registry/land-auctions.ts#get_land_auctions/#bid_on_land_auction` | Shared reserve; caller bid cannot forge win or below-reserve rent |
| Observation | `tools/registry/observability.ts#get_field_status`, `tools/registry/observe.ts#get_programs`, `engine/observe.ts#buildObservation`, `engine/observe-views.ts#MAX_OBSERVED_NOTICES/#NEAR_TERM_DEADLINE_DAYS` | programEligible + soil + drainage + conservation deadline/enabling tool disclosed |
| Programs / CRP | `engine/programs.ts#crpEnrollmentEffects/#crpCatalogParcelEligible/#fsaEligibilityForState`, `tools/registry/leases.ts#enroll_crp`, `engine/finance/transfers-night.ts#crpRentalNight` | Enrollment + Night rental live; effects readout display-only (CRP-01) |
| Invariants | `engine/state/invariants.ts#assertLand/#assertStateInvariants` | LAND-D parity gap confirmed |

No repository file outside `prompt_results/entity-readiness/land/crp-ready-strip-35/` was written. Source code, tests, catalogs, config and `lat.md/` were not modified.

## Not run

- No `bun test`, check chain, CI or test harness (explicitly forbidden by the operator).
- No live model provider / LLM API.
- No dispatcher probe (no operator authorization). Runtime **not re-probed**; committed artifacts are dated evidence only.

## Evidence classes

| Class | Used for |
|---|---|
| **source-verified** | Every stage claim, finding and "resolved since prior audit" row above |
| **committed-artifact** | None relied upon as proof of current behavior (scripted reference noted only as dated) |
| **runtime-probed** | None |
| **historical** | Prior folder IDs (LAND-A…E, CRP-B), prompt caveats (CRP-01, L-02/L-04/L-06) and prompt "resolved" notes — cross-checked, not trusted |

## Confidence

High on the catalog/identity, buy/sell, auction, lease, soil, NAV and invariant traces (direct call sites read). High that `crpEnrollmentEffects` is response-only and that `crpRentalNight` is the live settlement. Medium on the severity downgrade of LAND-A for this entity (hinges on catalog fallback being the only consumer of the flag). Medium on L-04's practical impact (mitigated by zone fan-out). Low on economics (no probe).
