# Verification

Evidence policy: every material claim in this report is classified as one of `source-verified`,
`committed-artifact`, `runtime-probed`, or `historical`. This pass executed **no** runtime probe,
no `bun test`, no full check chain and no live model provider, and it modified no source, test,
catalog, config or `lat.md/` file.

## Method

1. Read the required design docs: all non-test Markdown directly under `lat.md/`, root `README.md`
   and `CHANGELOG.md`, with emphasis on `land-water.md`, `crops.md`, `engine-support.md`,
   `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`,
   `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md` and `simulation.md`.
2. Re-derived current behaviour from the implementation, starting at `TOOL_REGISTRY` and following
   `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
   `normalizeToolArgKeys` → `invokeToolCore` → handler → engine mutation → scheduler/Night →
   observation → ledger/scoring → invariants.
3. Cross-checked `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` claims against
   the code. Prior audit IDs (`L-01`, `L-02`, `L-04`, `L-06`, `L-07`, `IR-01`) were re-checked against
   today's tree, not trusted as current.
4. Source-derived arithmetic was used only to prove units/reserves/horizon impossibilities; it is not
   reported as runtime success.

## Registry and dispatcher spine verified

| Check | Result | Evidence (`source-verified`) |
|---|---|---|
| Registry assembled once, sorted, no duplicate names | pass | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (882); duplicate scan in module init |
| Provider-visible admission (no placeholder / agent-unsafe) | pass | `registry.ts#providerVisibleTools` (1006), `#isAgentAdmitted` (1000); no `placeholder: true` entries under `tools/` |
| Exported schema matches dispatch (incl. required alternatives/aliases) | pass | `registry.ts#exportToolSchemas` (1208), `#withRequiredArgs` (776), `#withDeclaredRequiredArgs` (833) |
| State/phase availability filters | pass | `registry.ts#availableToolsForState` (1092); land/lease tools declare `phase: M/A/E` or `*` and no hidden prerequisite |
| Boundary validation, arg normalisation, ignored-arg policy | pass | `runner/tool-validation.ts#validateToolArgs` (252), `#unsupportedToolArgs` (134); `registry-types.ts#TOOL_ARG_ALIASES`/`normalizeToolArgKeys` |
| Dispatch order: round budget → phase → external labour → dry_run → shape/schema → normalise → invoke | pass | `runner/dispatcher.ts#invokeToolCore` (1124), `#invokeTool` (961) |
| Error classification separates agent errors from harness faults | pass | `tools/tool-codes.ts#classifyToolError`, `#requireToolResultCode`, `#toolStatusForCode` |
| Dry-run clones state and does not leak sealed outcomes | pass | `dispatcher.ts` dry-run path; `land-auctions.ts` `previewOnly` for `bid_on_land_auction` |
| Night invariant gate runs every day | pass | `engine/facade.ts#endPhase` → `state/invariants.ts#assertStateInvariants` (256) |

## Required `src/` symbols (spot-checked against the prompt)

| Symbol | File | Exists | Live caller |
|---|---|---|---|
| `parseParcelCatalog` / `loadParcelCatalog` | `catalog/parcels.ts` | yes | `catalog/loader.ts` (279) |
| `LandParcelState` / `Tenure` | `engine/state/land-state.ts` | yes | `state/types.ts` re-export |
| `FieldState.parcelFeatures` | `engine/state/field-state.ts` (44) | yes | scenario builder; acquisition paths omit (IR-01) |
| `parcelClosingCostsCents` / `parcelCostBasisCents` / `parcelCapitalGainCents` / `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | `engine/parcel-transfers.ts` | yes | `tools/registry/leases.ts#sell_land` / `#buy_land` |
| `parcelMinimumDownPaymentCents` / `PARCEL_MAX_LTV_PCT` | `engine/parcel-transfers.ts` | yes | `leases.ts#buy_land` |
| `revaluedLandQuoteCents` | `engine/parcel-transfers.ts` | yes | `leases.ts#buy_land` / `#sell_land` |
| `createLeaseAgreement` / `LEASE_INSTALLMENT_DAYS` / `leaseRentDueToday` / `splitLeaseRent` / `flexLeaseRentCents` | `engine/lease-engine.ts` | yes | `leases.ts`, `obligations-night.ts#leaseRentNight` |
| `renewLeasesOnNoticeDay` | `engine/lease-engine.ts` (1615) | yes | `finance/lending-night.ts` (178) |
| `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` | `engine/lease-shared.ts` | yes | `lease-engine.ts` (imported and used) |
| `settleLeaseAuction` / `leaseAuctionReserveCentsPerAcre` / `neighbourAuctionBids` | `engine/lease-engine.ts` | yes | `tools/registry/land-auctions.ts#bid_on_land_auction` |
| `expireRentRenegotiations` / `expireRentRenegotiationsForState` | `engine/lease-engine.ts` | yes | `finance/obligations-night.ts` (401), `engine/financial-lifecycle.ts` (354) |
| `renegotiateLeaseRent` | `engine/lease-engine.ts` (1031) | yes | `request_rent_renegotiation`, `decide_rent_renegotiation` |
| `createSoil` / `SOIL_NITROGEN_BASELINES` / `SOIL_TEXTURES` | `engine/soil.ts` | yes | acquisition, agronomy |
| `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` | `engine/soil.ts` | yes | `createSoil`, water retention |
| `phQualityFactor` / `nutrientSufficiency` / `applyLime` / `nutrientMassBalance` | `engine/soil.ts` | yes | `agronomy.ts` (2052), `crop-operations.ts` (752), `crop-nutrients.ts` (261) |
| `isTrafficable` / `soilTrafficabilityReason` / `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` | `engine/soil.ts` | yes | `registry-work-order-planting.ts`, `machinery/hire-contractor.ts`, `observability.ts` |
| `updateSoilWithFlux` / `waterStress` / `erosionLossKgHaPerYear` / `phosphorusPotassiumRunoffKgHa` | `engine/soil.ts` | yes | `agronomy-field-weather.ts` (313), `automation.ts` (620), `agronomy.ts` (1541), `observe-views.ts` (5622) |
| `withFieldHistory` / `cropHistorySequence` / `yearsSinceHistoryCrop` / `rotationAcceptance` / `rotationDiversityIndex` / `plantingRotationQuality` | `engine/field-history.ts` | yes | `crop-completion.ts`, `crop-operations.ts`, `registry-work-order-planting.ts` |
| `withPlantingHistoryQuality` | `engine/field-history.ts` (687) | yes | **no production caller** (IR-07; tests only) |
| `assertFieldZones` / `FIELD_ZONES_MIN/MAX` / `ZONE_YIELD_POTENTIAL_MIN/MAX` / `ZONE_ACRES_TOLERANCE` | `engine/field-zones.ts` | yes | `createFieldZones`, `assertRealismContracts` |
| `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` / `rollupZoneScalars` / `fieldZonesYieldFactor` | `engine/field-zones.ts` | yes | `createFieldZones`, `describeFieldZones`, `crop-zones.ts` |
| `zoneCropValues` | `engine/realism/zone-nav.ts` (17) | yes | `scoring.ts` (1586) |
| `zoneBriefingAlerts` | `engine/realism/zone-observation.ts` (53) | yes | `observe-views.ts` (7597) |
| `installTile` / `DEFAULT_TILE_SYSTEM` / `tileDrainageForSoilWater` / `drainedWaterloggingFactor` / `drainageTrafficabilityGain` | `engine/tile-drainage.ts` | yes | `field-work.ts` (`install_tile`), `agronomy-field-weather.ts`, `agronomy.ts` |
| `tileBlowoutProbability` / `applyTileBlowout` / `repairTileBlowout` / `drainageNightEffects` | `engine/tile-drainage.ts` | yes | `agronomy-field-weather.ts`, `crop-interventions.ts`, `automation.ts` (363) |
| `SOIL_QUALITY_CENTS_PER_ACRE` / `computeNav` / `computeDetailedNav` / `forcedLiquidationBreakdown` | `engine/scoring.ts` | yes | scoring, result cards, validation |
| `assertStateInvariants` | `engine/state/invariants.ts` (256) | yes | `tick.ts` (122), `facade.ts` (221/281/337/386) |
| `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas` | `tools/registry.ts` | yes | dispatcher / prompt builder |

## Required `lat.md` references

All prompt-cited documents resolve: `lat.md/land-water.md`, `lat.md/crops.md`,
`lat.md/engine-support.md`, `lat.md/scoring.md`, `lat.md/finance.md`, `lat.md/finance-night.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`,
`lat.md/simulation.md`, plus root `README.md` and `CHANGELOG.md`. Section headings cited
(e.g. `land-water#Parcels and ownership`, `land-water#Leases`, `land-water#Drainage`,
`land-water#Crop history and rotation`, `land-water#Irrigation timing`, `land-water#Water rights`,
`land-water#Irrigation hazards and frost`, `scoring#NAV and outcomes`) exist.

## Not re-probed

- No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider.
- The prior report's "13/13 anchors resolve" was a static anchor count only; this pass replaces it
  with the stage-by-stage trace above.
- Committed artifacts (the catalog JSON files) are treated as `committed-artifact` evidence; they
  document catalog data, not today's engine runtime.

## Reproduce

```bash
# Inspect the parcel and auction records
cat src/farmbench/catalog/data/parcels.json
cat src/farmbench/catalog/data/land-auctions/auctions.json

# Inspect the acquisition, scoring and water/lease entry points
sed -n '930,1210p' src/farmbench/tools/registry/leases.ts
sed -n '1090,1790p' src/farmbench/engine/scoring.ts
sed -n '236,1115p' src/farmbench/engine/lease-engine.ts
```
