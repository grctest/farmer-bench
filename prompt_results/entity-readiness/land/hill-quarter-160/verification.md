# Verification — source-only re-derivation

Audit date: 2026-12-29. Evidence class: **source-verified** only.

## What was run / not run

- **Run (allowed, read-only):** `rg`, `sed`, `cat`, `wc`, and small read-only greps over `src/` and `lat.md/`; no source, test, catalog, config, or `lat.md/` file was modified.
- **Not run:** `bun test`, the full check chain, a live model provider, and any fixed-seed dispatcher/engine probe (no explicit operator authorization). No runtime success is claimed.
- **Run identity used for reasoning/arithmetic:** `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon = 365 days (1,460 ticks).
- **Existing report state:** the previous `README.md`/stage/`findings-and-fixes.md`/`verification.md` files were replaced in place. No `prior/` or `probes/` folder exists in this entity directory, so nothing there was touched.

## Design docs read first (non-test Markdown)

- `lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/engine-support.md`
- `lat.md/scoring.md`, `lat.md/finance.md`, `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`
- `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`
- `README.md`, `CHANGELOG.md`
- `plans/` and `deferred/` were not read.

## Verified source anchors (current tree)

| Anchor | File | Exported | Live caller observed | Evidence |
|---|---|---|---|---|
| `catalog/data/parcels.json` (`hill_quarter_160`) | yes | — | `get_land_auctions`, `buy_land`, `create_lease` | source-verified |
| `catalog/parcels.ts#parseParcelCatalog` | yes | yes | `loadParcelCatalog`, public catalog | source-verified |
| `state/land-state.ts#LandParcelState` | yes | yes | writes in `leases.ts`, `land-auctions.ts`; reads in scoring | source-verified |
| `state/field-state.ts#FieldState` | yes | yes | all field tools | source-verified |
| `engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | `buy_land`, `sell_land`, `bid_on_land_auction` | source-verified |
| `engine/parcel-transfers.ts#parcelCostBasisCents` | yes | yes | `sell_land`, `observe-views.ts` | source-verified |
| `engine/parcel-transfers.ts#parcelCapitalGainCents` | yes | yes | `sell_land` | source-verified |
| `engine/parcel-transfers.ts#parcelSaleQuoteCents` | yes | yes | `sell_land`, auction | source-verified |
| `engine/parcel-transfers.ts#parcelSaleNetCashCents` | yes | yes | `sell_land`, `observe-views.ts` | source-verified |
| `engine/lease-engine.ts#createLeaseAgreement` | yes | yes | `create_lease`, `bid_on_land_auction` | source-verified |
| `engine/lease-engine.ts#LEASE_NOTICE_DAY` | yes | yes | `renewLeasesOnNoticeDay`, `createLeaseAgreement` | source-verified |
| `engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS` | yes | yes | `leaseRentDueToday`, `obligations-night.ts` | source-verified |
| `engine/lease-engine.ts#flexLeaseRentCents` | yes | yes | `leaseStructureSettlement` | source-verified |
| `engine/lease-engine.ts#renewLeasesOnNoticeDay` | yes | yes | `finance/lending-night.ts:178` | source-verified |
| `engine/lease-engine.ts#settleLeaseAuction` | yes | yes | `bid_on_land_auction` | source-verified |
| `engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` | yes | yes | `get_land_auctions`, `bid_on_land_auction`, `catalogLeaseRentPerAcreCents` | source-verified |
| `engine/lease-engine.ts#neighbourAuctionBids` | yes | yes | `get_land_auctions`, `bid_on_land_auction` | source-verified |
| `engine/lease-engine.ts#settleDueCropShare` | yes | yes | `lending-night.ts:177` | source-verified |
| `engine/lease-engine.ts#leaseStructureSettlement` | yes | yes | `settle_crop_share`, `leaseSettlementForAgreement` | source-verified |
| `engine/leases.ts#cropShareSettlementCents` | yes | yes | `settle_crop_share` (`leases.ts:2178`) | source-verified |
| `engine/lease-shared.ts#leaseNoticeRequiredDay` / `#missedNoticeRecurrenceDay` | yes | yes | `renewLeasesOnNoticeDay` | source-verified |
| `engine/soil.ts#createSoil` | yes | yes | `buy_land`, `create_lease`, auction, scenario | source-verified |
| `engine/soil.ts#SOIL_NITROGEN_BASELINES` | yes | yes | `createSoil`, migration | source-verified |
| `engine/soil.ts#SOIL_TEXTURES` | yes | yes | `createSoil`, validation | source-verified |
| `engine/soil.ts#fieldCapacityMmForTexture` / `#wiltingPointMmForTexture` | yes | yes | `createSoil` | source-verified |
| `engine/soil.ts#phQualityFactor` | yes | yes | `agronomy.ts:2052` | source-verified |
| `engine/soil.ts#nutrientSufficiency` | yes | yes | `crop-nutrients.ts`, `nutrient-demand.ts` | source-verified |
| `engine/soil.ts#applyLime` | yes | yes | `crop-operations.ts#applyLimeWorkOrder`, `soil-test` | source-verified |
| `engine/soil.ts#nutrientMassBalance` | yes | yes | `assertNutrientMassBalance` per flux | source-verified |
| `engine/soil.ts#isTrafficable` / `#soilTrafficabilityReason` | yes | yes | work-order gates, machinery, observation | source-verified |
| `engine/soil.ts#waterStress` | yes | yes | `automation.ts`, agronomy, observation | source-verified |
| `engine/soil.ts#updateSoilWithFlux` | yes | yes | `agronomy-field-weather.ts` | source-verified |
| `engine/soil.ts#erosionLossKgHaPerYear` / `#phosphorusPotassiumRunoffKgHa` | yes | yes | `agronomy.ts`, `observability.ts` | source-verified |
| `engine/soil.ts#slopePctForField` / `#coverFractionForField` / `#runoffForField` | yes | yes | `agronomy-field-weather.ts`, `observability.ts` | source-verified |
| `engine/field-history.ts#withFieldHistory` | yes | yes | `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts` | source-verified |
| `engine/field-history.ts#rotationAcceptance` | yes | yes | `crop-zones.ts`, `registry-work-order-planting.ts` | source-verified |
| `engine/field-history.ts#rotationDiversityIndex` | yes | yes | `rotationDiversityAdvisory` | source-verified |
| `engine/field-history.ts#plantingRotationQuality` | yes | yes | `registry-work-order-planting.ts:1598,2173` | source-verified |
| `engine/field-history.ts#zonedRotationPenaltyFactor` | yes | yes | `plantingRotationQuality` | source-verified |
| `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | yes | yes | `field-history.ts`, `registry-work-order-planting.ts` | source-verified |
| `engine/field-zones.ts#assertFieldZones` | yes | yes | `createFieldZones`, scenario (not the invariant hub; see F6) | source-verified |
| `engine/field-zones.ts#fieldZonesYieldFactor` / `#rollupZoneScalars` | yes | yes | `createFieldZones`, `describeFieldZones` | source-verified |
| `engine/field-zones.ts#buildFieldZonesFromSamples` / `#buildFieldZonesFromPlan` | yes | yes | `createFieldZones` | source-verified |
| `engine/realism/zone-nav.ts#zoneCropValues` | yes | yes | `scoring.ts:1586` | source-verified |
| `engine/realism/zone-observation.ts#zoneBriefingAlerts` | yes | yes | `observe-views.ts:7597` | source-verified |
| `engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | `drainageNightEffects`, `agronomy-field-weather.ts` | source-verified |
| `engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | `agronomy.ts:1858`, `spatial-nutrients` | source-verified |
| `engine/tile-drainage.ts#drainageNightEffects` | yes | yes | `automation.ts:363` | source-verified |
| `engine/tile-drainage.ts#installTile` | yes | yes | `field-work.ts:1574`, `coop-system.ts` | source-verified |
| `engine/tile-drainage.ts#applyTileBlowout` / `#repairTileBlowout` | yes | yes | `agronomy-field-weather.ts`, `crop-interventions.ts`, `infrastructure.ts` | source-verified |
| `engine/scoring.ts#computeNav` / `#computeDetailedNav` | yes | yes | runner, observation, get_nav_breakdown | source-verified |
| `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` | yes | yes | `environmentalQualityBreakdown` | source-verified |
| `engine/scoring.ts#forcedLiquidationBreakdown` | yes | yes | `scoring-nav`, `get_insolvency_status` | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | `facade.ts#endPhase`, persistence read | source-verified |

## Registry / schema checks

- Each of the following was found exactly once across `src/farmbench/tools/registry/*.ts` with `rg`:
  `buy_land`, `sell_land`, `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `lease_pasture`, `get_land_auctions`, `bid_on_land_auction`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `get_field_status`, `get_drainage_status`, `repair_tile`, `install_tile`, `apply_lime`, `get_management_zones`, `get_erosion_status`.
- `define_management_zones` is registered through the `DEFINE_MANAGEMENT_ZONES` constant (single definition).
- Phase availability: reads (`get_*`) are `phase: '*'`; mutations are `M/A/E` (`buy_land`, `sell_land`, `create_lease`, `bid_on_land_auction`, `install_tile`, `apply_lime`, renegotiation tools).
- No duplicate registration, placeholder, or shadow entry was found for the audited land tools.

## Unresolved / not verifiable in this pass

- Runtime behaviour of every handler (state mutation, snapshot hash stability, Night sweep results, terminal NAV) was not executed; see the prompt's authorization constraint.
- `hill_quarter_160` crop revenue, input cost and terminal profitability require a fixed-seed run.
- No `agent-readiness*/`, `code-quality*/`, sales or environmental audit was consulted for current status.

## Reference resolution spot-check

All `lat.md/...md#Symbol` anchors cited by the prompt resolve against the current tree (the same `src/` files and exports were located). The previously reported "Not verifiable" shell report was replaced with this source-verified audit.

## Post-implementation verification (2027-01-01)

The original audit above is preserved. The following checks were run after implementing F1–F8.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/land-hill-quarter-160.test.ts` | 9 pass / 0 fail (48 expect calls) — covers F1, F2, F2b, F3, F4, F5, F6, F7, F8 |
| `bun test tests/unit/engine/enh-slice-16.test.ts` | 14 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-16b.test.ts tests/unit/engine/pure-tenant-farmer-v6.test.ts` | 24 pass / 0 fail |
| `bun test tests/unit/engine/soil-erosion-runoff-readiness.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/engine/v3-owned-fixes.test.ts tests/unit/entity-readiness/workers-landlord.test.ts` | 39 pass / 3 fail — all three are pre-existing shared-tree failures (v3 `trigger-flex` now rejected by the runner unsupported-arg policy for `revenueCents`; LAND-06 relationship score 50 vs 80/20). The updated stale expectations for F3 (`v3` hill rent, LAND-05) pass |
| `bun test tests/unit/land-fixes-auctions-observation.test.ts` | 5 pass / 2 fail — pre-existing shared-tree gridRef invariant on the cloned `F-901` field (`gridRef.fieldId` is `F-001`) |
| `bunx biome check <touched src + test files>` | 0 errors; pre-existing `noShadow` / unused-import warnings only |
| `bun run catalog` | passed (catalog hash 8fa90931…; `erodible` feature validates) |
| `bun run lat-coverage` | exits 1 on 20 pre-existing duplicate `@lat` targets; no new tag introduced by this change |
| `bun run types` | terminated at 240 s timeout (SIGTERM) — environment-limited; not verified |

Runtime probe note: no full 365/730-day fixed-seed sweep was run (task forbids long sweeps). Each finding has an end-to-end dispatcher/Night regression test in `land-hill-quarter-160.test.ts`.

