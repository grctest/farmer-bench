# Verification — `dads_place_240`

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Probe parameters (fixed, not executed)

- Seed: `dads-place-audit-01`
- Ruleset: `standard`
- Opening scenario: `standard`
- Horizon: 365 days (second-season extension: 730 days)
- Evidence class of all claims in this folder: `source-verified`. No `runtime-probed` or `committed-artifact` claim is made.

## Key source anchors (resolved)

| Anchor | File | Line | Present / live caller |
|---|---|---|---|
| `dads_place_240` catalog row | `src/farmbench/catalog/data/parcels.json` | 63 | present (240 ac, B+, 790,000¢/ac) |
| `auction_dads_place_sale` | `src/farmbench/catalog/data/land-auctions/auctions.json` | 66 | present (sale, reserve 189,600,000, days 120–135) |
| `LandParcelState` | `src/farmbench/engine/state/land-state.ts` | 19 | present (tenure, acres, soilClass, annualRentCents, marketValueCents, mortgageBalanceCents) |
| `parseParcelCatalog` | `src/farmbench/catalog/parcels.ts` | 113 | loads `parcels.json` |
| `PARCEL_CLOSING_COST_PCT` / `parcelClosingCostsCents` | `src/farmbench/engine/parcel-transfers.ts` | 11 / 83 | 2%; live in `buy_land`/`sell_land` |
| `parcelCostBasisCents` / `parcelCapitalGainCents` | `src/farmbench/engine/parcel-transfers.ts` | 121 / 105 | live in `sell_land` |
| `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | `src/farmbench/engine/parcel-transfers.ts` | 146 / 157 | live in `sell_land` / observation |
| `revaluedLandQuoteCents` | `src/farmbench/engine/parcel-transfers.ts` | 34 | live in `buy_land`/`sell_land` |
| `parcelMinimumDownPaymentCents` | `src/farmbench/engine/parcel-transfers.ts` | 61 | live in `buy_land` |
| `buy_land` | `src/farmbench/tools/registry/leases.ts` | 933 | provider-visible, phase M/A/E |
| `sell_land` | `src/farmbench/tools/registry/leases.ts` | 1207 | provider-visible, phase M/A/E |
| `create_lease` | `src/farmbench/tools/registry/leases.ts` | 543 | provider-visible |
| `get_lease_status` / `give_lease_notice` / `terminate_lease` | `src/farmbench/tools/registry/leases.ts` | 2229 / 2296 / 2363 | provider-visible |
| `settle_crop_share` | `src/farmbench/tools/registry/leases.ts` | 1921 | provider-visible |
| `get_land_auctions` / `bid_on_land_auction` | `src/farmbench/tools/registry/land-auctions.ts` | 148 / 329 | provider-visible |
| `request_rent_renegotiation` / `decide_rent_renegotiation` | `src/farmbench/tools/registry/land-auctions.ts` | 820 / 926 | provider-visible |
| `createLeaseAgreement` | `src/farmbench/engine/lease-engine.ts` | 236 | live via `create_lease`, `bid_on_land_auction` |
| `LEASE_INSTALLMENT_DAYS` | `src/farmbench/engine/lease-engine.ts` | 41 | `[1, 215]` |
| `LEASE_NOTICE_DAY` | `src/farmbench/engine/lease-shared.ts` | 12 | 185 |
| `leaseRentDueToday` / `splitLeaseRent` / `flexLeaseRentCents` | `src/farmbench/engine/lease-engine.ts` | 440 / 325 / 643 | live in rent settlement |
| `cropShareSettlement` / `settleDueCropShare` / `leaseStructureSettlement` | `src/farmbench/engine/lease-engine.ts` | 531 / 1192 / 576 | live in Night / tool |
| `renewLeasesOnNoticeDay` | `src/farmbench/engine/lease-engine.ts` | 1615 | live in `lending-night.ts:178` |
| `expireRentRenegotiations` | `src/farmbench/engine/lease-engine.ts` | 1842 | live in `financial-lifecycle.ts:354` + `obligations-night.ts:401` |
| `leaseAuctionReserveCentsPerAcre` / `neighbourAuctionBids` / `settleLeaseAuction` | `src/farmbench/engine/lease-engine.ts` | 810 / 861 / 928 | live in land-auctions tools |
| `createSoil` / `SOIL_NITROGEN_BASELINES` / `SOIL_TEXTURES` | `src/farmbench/engine/soil.ts` | 191 / 103 / 27 | live in field creation |
| `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` | `src/farmbench/engine/soil.ts` | 265 / 270 | live in `createSoil` |
| `phQualityFactor` / `nutrientSufficiency` / `applyLime` / `nutrientMassBalance` | `src/farmbench/engine/soil.ts` | 754 / 818 / 733 / 1015 | live |
| `isTrafficable` / `soilTrafficabilityReason` | `src/farmbench/engine/soil.ts` | 684 / 466 | live in work-order gates and observability |
| `waterStress` / `updateSoilWithFlux` | `src/farmbench/engine/soil.ts` | 673 / 521 | live in agronomy / automation |
| `erosionLossKgHaPerYear` / `phosphorusPotassiumRunoffKgHa` / `runoffForField` | `src/farmbench/engine/soil.ts` | 1246 / 1435 / 1394 | live in agronomy / observation / Night runoff |
| `withFieldHistory` / `rotationAcceptance` / `plantingRotationQuality` | `src/farmbench/engine/field-history.ts` | 24 / 153 / 662 | live |
| `ROTATION_INTERVAL_YEARS` | `src/farmbench/engine/crop-quality.ts` | 1778 | live via field-history/planting |
| `assertFieldZones` / `FIELD_ZONES_MIN` / `FIELD_ZONES_MAX` / `ZONE_ACRES_TOLERANCE` | `src/farmbench/engine/field-zones.ts` | 73 / 31 / 34 / 41 | live in `createFieldZones` and invariants |
| `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` / `rollupZoneScalars` / `fieldZonesYieldFactor` | `src/farmbench/engine/field-zones.ts` | 315 / 382 / 254 / 175 | live in `createFieldZones` / description |
| `zoneCropValues` / `zoneBriefingAlerts` | `src/farmbench/engine/realism/zone-nav.ts` / `zone-observation.ts` | 17 / 53 | live in `scoring.ts:1586` / `observe-views.ts:7597` |
| `installTile` / `DEFAULT_TILE_SYSTEM` | `src/farmbench/engine/tile-drainage.ts` | 228 / 96 | live in `install_tile` tool |
| `tileDrainageForSoilWater` / `drainedWaterloggingFactor` / `drainageTrafficabilityGain` | `src/farmbench/engine/tile-drainage.ts` | 311 / 375 / 450 | live in agronomy / Night |
| `tileBlowoutProbability` / `applyTileBlowout` / `repairTileBlowout` | `src/farmbench/engine/tile-drainage.ts` | 556 / 687 / 737 | live in agronomy / `repair_tile` |
| `drainageNightEffects` | `src/farmbench/engine/tile-drainage.ts` | 905 | live in `automation.ts:363` |
| `SOIL_QUALITY_CENTS_PER_ACRE` | `src/farmbench/engine/scoring.ts` | 433 | live in `environmentalQualityBreakdown` |
| `computeNav` / `computeDetailedNav` / `forcedLiquidationBreakdown` | `src/farmbench/engine/scoring.ts` | 1141 / 2045 / 1486 | live |
| `lienSaleGuard` / `landMortgageLoans` / `isLandMortgageLoanId` | `src/farmbench/engine/lender.ts` | 912 / 830 / 825 | live in `sell_land` / scoring |
| `MAX_OBSERVED_NOTICES` / `NEAR_TERM_DEADLINE_DAYS` | `src/farmbench/engine/observe-views.ts` | 138 / 141 | 100 / 3 |
| `buildObservation` / `buildObservationTail` | `src/farmbench/engine/observe.ts` / `observe-views.ts` | 5509 / 7459 | live |
| `namedDeadlines` (lease notice deadline) | `src/farmbench/engine/observe-alerts.ts` | 780 / 984 | live in observation |
| `get_field_status` / `get_drainage_risk` / `get_field_microclimate` | `src/farmbench/tools/registry/observability.ts` | 504 / 2605 / 2531 | provider-visible |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | (exported) | live |

## Source-derived arithmetic record (`dads_place_240`, 240 ac, B+, 790,000¢/ac)

| Quantity | Value | Formula / source |
|---|---|---|
| List price | 189,600,000¢ | 790,000 × 240 (`buy_land`) |
| Closing (2%) | 3,792,000¢ | `parcelClosingCostsCents` |
| All-cash total | 193,392,000¢ | price + closing |
| Min down payment (80% LTV) | 38,678,400¢ | `parcelMinimumDownPaymentCents` |
| Land mortgage at 80% LTV | 154,713,600¢ | total − down payment |
| Annual land-mortgage interest (6.25%) | ≈ 9,669,600¢ | 154,713,600 × 625 bps (DP-01) |
| Annual property tax | 888,000¢ | 240 × 3,700 (`agAssessmentCentsPerAcre` midpoint) |
| Engine lease rent (B+ cap rate 3.2%, soil 1.01) | ≈ 25,533¢/ac → 6,127,920¢/yr | `leaseAuctionReserveCentsPerAcre` at cycle 1 |
| Sale auction reserve | 189,600,000¢ | `auctions.json` |
| Tile install (default) | 22,800,000¢ | 240 × 95,000 (`DEFAULT_TILE_SYSTEM`) |
| Soil-quality NAV at fresh loam | −848,640¢ | 240 × 8,000 × (0.5581−1) |
| DP-01 NAV overstatement after 1 yr financing | ≈ +9.67M¢ | accrued interest on excluded loan |

## Checks performed

- Traced each stage from `TOOL_REGISTRY` / `leasesToolEntries` / `landAuctionsToolEntries` / `infrastructureToolEntries` through `availableToolsForState`, schema, handler, engine mutation, Night/scheduler caller, persisted state, observation and NAV/invariants.
- Confirmed live callers for every prompt-named helper except `withPlantingHistoryQuality` (DP-05, dead).
- Confirmed the prompt's advisory-only claims are accurate as of today's source: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` have only read-side callers (`observability.ts`); `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` are quoted by `terminate_lease` only; `cropShareSettlementCents` is consumed by `settle_crop_share` (`leases.ts:2178`).
- Confirmed `request_rent_renegotiation` records `pending` with 14-day expiry, `expireRentRenegotiations` is live via `financial-lifecycle.ts` and `obligations-night.ts`, and `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are live.
- Confirmed the prompt's "resolved" notes: `water-rights.ts#parcelSupportsIrrigation` exists; capital gain is bounded via `revaluedLandQuoteCents`; LTV down payment clamp is live; soil class and parcel features are published on `get_field_status`/`get_land_auctions`.

## Not verified

- No fixed-seed dispatcher run: runtime success, the auction win path, the financed purchase path, 365-day terminal state, second-season persistence and economic viability are unproven (DP-12).
- No schema-count / registry-duplication sweep was executed beyond the targeted per-tool trace.


## Post-implementation verification (2026-12-30)

Evidence class: `runtime-probed` for the regression file and targeted probes; `source-verified` for the shared-tree confirmations.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/land-dads-place-240.test.ts` | 10 pass / 0 fail (DP-01 … DP-11 regressions) |
| `bun test tests/unit/engine/enh-slice-16.test.ts tests/unit/land-auction-fixes.test.ts` | 30 pass / 0 fail once the notice-missed assertions use a post-day-185 clock and the advertised-lot count includes the new rent lot |
| `bun test tests/unit/land-fixes-zones-advisories.test.ts` | 4 pass / 1 fail — the remaining failure is the unrelated shared-tree `planned zones commit atomically` case (zones, not touched here) |
| `bun run catalog` | OK — the new `auction_dads_place_rent` row validates (catalog hash 3d6d802e…) |
| `bunx biome check <touched files>` | clean for this change; one pre-existing formatting diff in `engine/finance.ts` (emergency micro block, another worker) |
| Fixed-seed probe `dads-place-audit-01` (financed `buy_land` + 30 nights of `endPhase`) | loan grew to 154,740,092¢ and `parcel.mortgageBalanceCents` matched exactly (DP-01) |

Not run: the full 365/730-day dispatcher sweep (environment instruction forbids long sweeps; ~3s per simulated day on this box). The fixed-seed probe above and the regression tests cover the same acquisition → accrual → lease → sale loop at day granularity.
