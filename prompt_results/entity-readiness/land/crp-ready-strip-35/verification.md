# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Runtime probes, `bun test`, the full check chain and a live model provider were not run.

## Source symbol anchors

| Anchor | File present | Symbol present | Export/caller check | Evidence class |
|---|---|---|---|---|
| `src/farmbench/catalog/data/parcels.json` | yes | `crp_ready_strip_35` | 35 ac, C, `program_eligible`, 180,000¢/ac | source-verified |
| `src/farmbench/catalog/parcels.ts#parseParcelCatalog` | yes | yes | exported/loadable; schema rejects unknown features | source-verified |
| `src/farmbench/engine/state/land-state.ts#LandParcelState` | yes | yes | tenure/market/mortgage fields | source-verified |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | `parcelFeatures`, soil, history, zones, drainage | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#PARCEL_CLOSING_COST_PCT` | yes | yes | 2% constant; called by closing/sale math | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | called by `buy_land`/`sell_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents` | yes | yes | called by `sell_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` | yes | yes | called by `sell_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelSaleQuoteCents` | yes | yes | called by `sell_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelSaleNetCashCents` | yes | yes | called by `sell_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#parcelMinimumDownPaymentCents` | yes | yes | called by `buy_land` | source-verified |
| `src/farmbench/engine/parcel-transfers.ts#revaluedLandQuoteCents` | yes | yes | called by buy/sell | source-verified |
| `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | yes | yes | called by lease/auction paths | source-verified |
| `src/farmbench/engine/lease-engine.ts#LEASE_NOTICE_DAY` | yes | yes | 185; imported into lease registry | source-verified |
| `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS` | yes | yes | [1,215]; used by lease finance | source-verified |
| `src/farmbench/engine/lease-engine.ts#leaseRentDueToday` | yes | yes | used by payable/obligations | source-verified |
| `src/farmbench/engine/lease-engine.ts#splitLeaseRent` | yes | yes | called by `createLeaseAgreement` | source-verified |
| `src/farmbench/engine/lease-engine.ts#flexLeaseRentCents` | yes | yes | called by `leaseStructureSettlement` | source-verified |
| `src/farmbench/engine/lease-engine.ts#cropShareSettlement` | yes | yes | called by lease settlement | source-verified |
| `src/farmbench/engine/lease-engine.ts#settleDueCropShare` | yes | yes | called by `finance/lending-night.ts` | source-verified |
| `src/farmbench/engine/lease-engine.ts#leaseStructureSettlement` | yes | yes | called by scheduled settlement | source-verified |
| `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` | yes | yes | called by `finance/lending-night.ts` | source-verified |
| `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` | yes | yes | called by lease/auction reads | source-verified |
| `src/farmbench/engine/lease-engine.ts#neighbourAuctionBids` | yes | yes | called by auction read/bid | source-verified |
| `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` | yes | yes | called by `bid_on_land_auction` | source-verified |
| `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` | yes | yes (tool) | pending + 14-day expiry live | source-verified |
| `src/farmbench/engine/lease-engine.ts#expireRentRenegotiations` | yes | yes | called by financial lifecycle and lease decision | source-verified |
| `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay` | yes | yes | called by lease status/renewal | source-verified |
| `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` | yes | yes | called by renewal | source-verified |
| `src/farmbench/engine/soil.ts#createSoil` | yes | yes | called by acquisition and opening | source-verified |
| `src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES` | yes | yes | used by `createSoil` | source-verified |
| `src/farmbench/engine/soil.ts#SOIL_TEXTURES` | yes | yes | closed six-texture union | source-verified |
| `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture` | yes | yes | called by soil creation | source-verified |
| `src/farmbench/engine/soil.ts#wiltingPointMmForTexture` | yes | yes | called by soil creation | source-verified |
| `src/farmbench/engine/soil.ts#phQualityFactor` | yes | yes | called in agronomy | source-verified |
| `src/farmbench/engine/soil.ts#nutrientSufficiency` | yes | yes | called by nutrient uptake | source-verified |
| `src/farmbench/engine/soil.ts#applyLime` | yes | yes | called by lime handler/crop ops | source-verified |
| `src/farmbench/engine/soil.ts#nutrientMassBalance` | yes | yes | called by `updateSoilWithFlux` | source-verified |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | called by work-order gate | source-verified |
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | called by planting/status | source-verified |
| `src/farmbench/engine/soil.ts#waterStress` | yes | yes | live agronomy channel and diagnostics | source-verified |
| `src/farmbench/engine/soil.ts#updateSoilWithFlux` | yes | yes | sole field weather soil-water writer | source-verified |
| `src/farmbench/engine/soil.ts#erosionLossKgHaPerYear` | yes | yes | called by agronomy | source-verified |
| `src/farmbench/engine/soil.ts#phosphorusPotassiumRunoffKgHa` | yes | yes | called by `runoffForField` / erosion read | source-verified |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | called by agronomy weather/runoff | source-verified |
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | called by soil flux | source-verified |
| `src/farmbench/engine/field-history.ts#withFieldHistory` | yes | yes | called by harvest completion | source-verified |
| `src/farmbench/engine/field-history.ts#rotationAcceptance` | yes | yes | called by planting/rotation penalty | source-verified |
| `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` | yes | yes | called by rotation | source-verified |
| `src/farmbench/engine/field-history.ts#rotationDiversityIndex` | yes | yes | exported/advisory read | source-verified |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | called by creation/invariants | source-verified |
| `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | yes | yes | zone summary result | source-verified |
| `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | yes | yes | called by `scoring.ts#cropAssetValues` | source-verified |
| `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | yes | yes | fanned into `buildObservation` | source-verified |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | called by agronomy weather | source-verified |
| `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | called by agronomy | source-verified |
| `src/farmbench/engine/tile-drainage.ts#drainageNightEffects` | yes | yes | called by Night automation | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | called by scoring | source-verified |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | called by scoring | source-verified |
| `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` | yes | yes | 8,000; used in environmental quality | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | hub includes land/leases/soils/drainage/history | source-verified |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | called by `fsaEligibilityForState` / readout | source-verified |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | called only by `enroll_crp` response | source-verified |
| `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | called by `finance-system.ts` Night | source-verified |

## Tool registration and schema checks

| Tool | Registry entries | Phase | Availability / required inputs | Result |
|---|---:|---|---|---|
| `get_field_status` | 1 | `*` | Generated schema; field id aliases and paging | pass with CRP-06 read gap |
| `get_land_auctions` | 1 | `*` | Generated schema; no required args | pass; held-lot projection gap CRP-10 |
| `buy_land` | 1 | M/A/E | Explicit schema; `parcelId`/`parcel_id` | pass |
| `sell_land` | 1 | M/A/E | Generated schema; parcel aliases | pass with CRP-07 |
| `create_lease` | 1 | M/A/E | Generated schema; parcel aliases + optional structure/acres | pass with CRP-04 |
| `bid_on_land_auction` | 1 | M/A/E | Required auction and bid aliases | pass |
| `request_rent_renegotiation` | 1 | M/A/E | Required lease id; owner binding check | pass |
| `decide_rent_renegotiation` | 1 | M/A/E | Required request/decision; owner binding check | pass |
| `give_lease_notice` | 1 | M/A/E | Required lease id | pass |
| `terminate_lease` | 1 | M/A/E | Required lease id | pass |
| `enroll_crp` | 1 | M/A/E | Parcel id, optional active lease id | pass with CRP-01/05 |
| `install_tile` | 1 | M/A/E | Field id, optional bounded design | pass |
| `get_drainage_status` | 1 | `*` | Optional field id | pass |
| `repair_tile` | 1 | M/A/E | Field id | pass |
| `define_management_zones` | 1 | `*` | Explicit schema; field id + plan/samples | pass |
| `get_programs`, `get_fsa_payment`, `file_acreage_report`, `apply_grant` | 1 each | `*`/M/A/E | Source-verified | pass |

## Material claims checked

- `parcels.json` contains exactly one `crp_ready_strip_35` record; 35 acres, C, `program_eligible`, 180,000¢/acre.
- `PARCEL_CLOSING_COST_PCT = 2`; 35 × 180,000 = 6,300,000¢; closing 126,000¢; total 6,426,000¢.
- `DEFAULT_TILE_SYSTEM` is 15 m / 1.1 m / 12 mm/day / 95,000¢/acre; 35-acre install = 3,325,000¢.
- `crpAnnualPaymentCents(35)` = 936,250¢ at the calibrated midpoint.
- The current source compares `clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY`, with `CRP_PAYMENT_DAY = 200` and calibrated day = 275; this makes day 200 the live first payment day.
- `crpCoverCashCropBreached` uses only live `field.cropStand`; persisted `crp_planting` violations are not read by `crpRentalNight`.
- `create_lease` does not post elapsed installments; `leaseRentNight` only runs on exact days 1 and 215.
- `get_field_status` emits `programEligible` through catalog fallback but no CRP enrolled status; `observe-alerts.ts` only emits a CRP deadline after `crp:` exists.
- `sell_land` calls `lienSaleGuard` and removes the parcel from state; `bid_on_land_auction` sale does not call `recordPurchaseBasis`.

## Non-execution note

No fixed-seed public-dispatcher probe was run, so no claim of runtime success is made. The audit establishes source-level reachability, mutations and defects only. `bun test`, the full check chain, and a live model provider were intentionally not run.

---

## Implementation-pass verification (2027-01-01)

Commands executed after the implementation pass, with exact results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crp-implementation.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crp-ready-strip-35-impl.test.ts` | 12 pass, 0 fail |
| `bun test tests/lease-settlement.test.ts tests/field-history.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/land-auction-fixes.test.ts tests/unit/land-fixes-auctions-observation.test.ts` | 21 pass, 2 fail (shared-tree `gridRef` invariant from another worker; see below) |
| `bun test tests/unit/engine/enh-slice-16b.test.ts tests/unit/land-fixes-tenure.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/engine/crp-carbon-double-dip.test.ts tests/unit/engine/enh-night-exactly-once.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/w2-compliance.test.ts tests/unit/backlog-agent2.test.ts` | 30 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-landlord.test.ts` | 28 pass, 2 fail (LAND-06 negotiation standing; shared-tree `negotiation.ts` change, unrelated) |
| `bunx tsc --noEmit` | exit 0 |
| `bunx biome check <touched files>` | no errors (non-blocking warnings only) |

### Shared-tree failures (not in this report's scope)

- `tests/unit/land-fixes-auctions-observation.test.ts` (2): `INVARIANT_VIOLATION` message `field F-901 gridRef is invalid`, from an invariant added in `src/farmbench/engine/state/invariants-advanced-systems.ts` by another parallel worker (the test fixture clones a field with a different id but keeps the original gridRef).
- `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-06 (2): `relationshipScore` resolved to 50 instead of 20, from another worker's `src/farmbench/engine/negotiation.ts` change (profile terms persistence). Not touched by this report.

### New regression coverage (this pass)

`tests/unit/entity-readiness/crp-ready-strip-35-impl.test.ts` — CRP-01 leased rent obligation consumed, CRP-03 post-payment clawback + replay idempotence, CRP-04 full late-lease installment backfill, CRP-06 field status conservationUse + observation opportunity, CRP-07 auction purchase basis, CRP-08 zoned legume quality credit, CRP-09 persisted parcelFeatures, L-06 mortgage/feature invariant reconciliation.
