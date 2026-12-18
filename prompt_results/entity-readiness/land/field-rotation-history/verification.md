# Verification and limits — field history and rotation memory

Current source snapshot: commit `4c62961e3`. This audit is **source-only** and **runtime-not-re-probed**.

## What was checked (source-first)

Core history and rotation:
- `src/farmbench/engine/field-history.ts` (full file): `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `hasHistoryRecordForCropYear`, `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationAcceptance` (`:149-210`, 0.7 floor at `:199`), `rotationDiversityIndex`, `rotationDiversityAdvisory`, `zoneHistoryKey`, `withZonedHistory`, `mergeFieldZoneHistoriesToField`, `mergePriorCropHistoriesToField`, `withFieldAndZoneHistory`, `withFieldAndZoneHistoryOncePerCropYear`, `rotationPenaltyForFieldZone`, `zonedRotationPenaltyFactor` (`:538-561`), `withFieldZoneHistories` (`:593-622`), `plantingRotationQuality` (`:638-657`), `withPlantingHistoryQuality`, unharvested and plow-obligation markers.
- `src/farmbench/engine/crop-quality.ts`: `refinedRotationQualityFactor` (`:643-678`), `rotationQualityCreditEligibleSuccessor` (`:636`), `ROTATION_INTERVAL_YEARS` (`:1680-1696`), `ROTATION_PATHOGEN_HOST_GROUPS` (`:1652`).
- `src/farmbench/engine/agronomy.ts:2035-2053` (double application, FH-A); `src/farmbench/engine/spatial/grid-tick.ts:978-983` (single-application competing path).
- Zoned write path: `crop-zones.ts#appendZoneHistory`/`#zoneHistoryContributionsFromZones` (`:1484`, `:1489-1506`), `crop-zone-commit.ts#mirrorHarvestZoneHistories` (`:242-255`, `:1120`), `field-zones.ts:502-504`.
- Invariants: `state/invariants-extra.ts#assertHistoryAndGradedLots` (`:2318-2376`), `state/invariants.ts:144`; `FieldState.fieldHistory`/`zoneHistories` and `FieldHistoryEntry` in `state/field-state.ts:136-145, 432-437`.
- Observation: `tools/registry/observability.ts#get_field_status` (`:498`, memory at `:1115-1121`, pathogen pressure at `:689-695`), `#get_zone_detail` (`:1224-1387`), `engine/realism/zone-observation.ts#zoneBriefingAlerts` (`:45-69`), `engine/zone-observability.ts#buildZoneAlerts` (`:559-617`), `engine/observe.ts:303-316`, `observe-views.ts` constants `MAX_OBSERVED_NOTICES=100` / `NEAR_TERM_DEADLINE_DAYS=3` (`:30`, `:33`).
- Registry plumbing: `tools/registry.ts` (`TOOL_REGISTRY:844`, `providerVisibleTools:968`, `availableToolsForState:1054`, `exportToolSchemas:1157`); single registration each for `get_field_status`, `get_zone_detail`, `get_land_auctions`, `request_rent_renegotiation`, `get_drainage_status`, `check_rotation`.
- Leases: `lease-shared.ts:12,21,30`; `lease-engine.ts:41,261,421,624,999,1583,1810,1861`; `leases.ts:30,236,242`; `financial-lifecycle.ts:344`; `finance/obligations-night.ts:401`; `finance/lending-night.ts:130-131`; `registry/land-auctions.ts:675-727`; `registry/leases.ts:1919,2235`.
- Soil/trafficability/NAV: `soil.ts` readers; `scoring.ts:406` (`SOIL_QUALITY_CENTS_PER_ACRE = 8_000`), `:605-626` (0.5-1.1 clamp, compaction/deep/stone write-downs), `realism/zone-nav.ts#zoneCropValues`.
- Drainage: `tile-drainage.ts` (`DEFAULT_TILE_SYSTEM:70`, `tileDrainageForSoilWater:230`, `drainedWaterloggingFactor:294`, `drainageTrafficabilityGain:369`, `tileBlowoutProbability:466`, `applyTileBlowout:573`, `repairTileBlowout:592`, `drainageNightEffects:750`), `agronomy-field-weather.ts:188/312`, `automation.ts:357`, `registry/infrastructure.ts:956/1088`.
- Zones: `field-zones.ts` (`FIELD_ZONES_MIN:31`, `MAX:34`, `ZONE_YIELD_POTENTIAL_MIN:36`, `ZONE_ACRES_TOLERANCE:41`, `assertFieldZones:73`, `fieldZonesYieldFactor:175`, `createFieldZones:492`).
- Design docs: `lat.md/land-water.md` (especially :57-65 Crop history and rotation), `lat.md/crops.md:104-126`, `lat.md/scoring.md`, `lat.md/engine-support.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

## What was NOT run

- No `bun test`, check chain, CI or test harness (operator prohibition).
- No fixed-seed public-dispatcher probe (no explicit operator authorization). Runtime behavior was **not re-probed**; dispatcher success, terminal-state reachability and measured economics are not claimed.
- No live model provider / LLM API.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only files under `prompt_results/entity-readiness/land/field-rotation-history/` were written (existing files overwritten as instructed).

## Evidence classes used

| Class | Used for |
|---|---|
| **source-verified** | Every stage verdict and all findings FH-A..FH-E; symbol/caller/constant existence and arithmetic derived from current `src/`. |
| **committed-artifact** | none (no dated probe artifact consulted for current status). |
| **runtime-probed** | none. |
| **historical** | Prior report snapshot `04d291f4c` and prompt notes F-04/F-06/FH-01 — cross-checked, not used to establish current status. |

## Persona record

Seed `1`; ruleset `standard` with `realism_v1` cross-check; opening scenario `standard`; horizon 365 days plus a 730-day second-season extension considered for durability. These are audit parameters only; no run was executed.

## Confidence and limits

- **High** confidence on FH-A: both factors are literal multiplicands in one `managementQuality` expression (`agronomy.ts:2038-2046`) and both read history derived from the same zone merge.
- **High** confidence on FH-B, FH-C, FH-D, FH-E: each is a direct absence/presence check against the named file and symbol.
- **Low** confidence on economics: no authorized run; source-only arithmetic proves the double-penalty magnitude but cannot prove a 365/730-day path reaches terminal state or that the entity is profitable. Neither generic reference profitability nor one seed would establish entity profitability.
- Guard paths (strict `ROTATION_REJECTED`, unknown zone id, cap/dedup invariants, missed-lease-notice rollover) were verified as code paths only; they were not exercised at runtime.
